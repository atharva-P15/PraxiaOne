"""MED-BERT + Gemini pipeline: POST /ai/generate-insights, copilot chat."""

from datetime import datetime, timezone
from typing import Annotated, Any

from bson import ObjectId
from fastapi import APIRouter, Depends
from pymongo.database import Database

from ai_engine.copilot_gemini import generate_copilot_reply
from ai_engine.gemini_explainer import generate_insights_text
from ai_engine.risk_predictor import predict_risks
from database import get_db
from deps import get_current_user_id, user_doc
from models import CopilotChatRequest, CopilotChatResponse, CopilotMessageOut, GenerateInsightsResponse, RiskScores
from routers.actions import DEFAULT_ACTIONS, _week_bounds

router = APIRouter(prefix="/ai", tags=["ai"])


def _latest_labs(db: Database, uid: str) -> dict[str, Any]:
    doc = db.lab_results.find_one({"user_id": ObjectId(uid)}, sort=[("date_recorded", -1)])
    if not doc:
        return {}
    return {
        "cholesterol": doc.get("cholesterol"),
        "blood_sugar": doc.get("blood_sugar"),
        "hba1c": doc.get("hba1c"),
        "weight": doc.get("weight"),
        "blood_pressure_systolic": doc.get("blood_pressure_systolic"),
        "blood_pressure_diastolic": doc.get("blood_pressure_diastolic"),
    }


def _latest_metrics(db: Database, uid: str) -> dict[str, Any]:
    doc = db.health_metrics.find_one({"user_id": ObjectId(uid)}, sort=[("recorded_at", -1)])
    if not doc:
        return {}
    return {
        "heart_rate": doc.get("heart_rate"),
        "spo2": doc.get("spo2"),
        "blood_sugar": doc.get("blood_sugar"),
        "weight": doc.get("weight"),
        "blood_pressure_systolic": doc.get("blood_pressure_systolic"),
        "blood_pressure_diastolic": doc.get("blood_pressure_diastolic"),
    }


@router.post("/generate-insights", response_model=GenerateInsightsResponse)
def generate_insights(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    user = user_doc(db, uid)
    labs = _latest_labs(db, uid)
    metrics = _latest_metrics(db, uid)

    profile: dict[str, Any] = {
        "age": user.get("age"),
        "gender": user.get("gender"),
        "cholesterol": labs.get("cholesterol"),
        "blood_sugar": labs.get("blood_sugar") or metrics.get("blood_sugar"),
        "hba1c": labs.get("hba1c"),
        "weight": labs.get("weight") or metrics.get("weight"),
        "blood_pressure_systolic": labs.get("blood_pressure_systolic") or metrics.get("blood_pressure_systolic"),
        "blood_pressure_diastolic": labs.get("blood_pressure_diastolic") or metrics.get("blood_pressure_diastolic"),
        "heart_rate": metrics.get("heart_rate"),
        "spo2": metrics.get("spo2"),
    }

    risks = predict_risks(profile)
    summary, bullets = generate_insights_text(risks, profile)

    insight_doc = {
        "user_id": ObjectId(uid),
        "risk_scores": risks,
        "ai_summary": summary,
        "recommended_actions": bullets,
        "created_at": datetime.now(timezone.utc),
    }
    ins = db.ai_insights.insert_one(insight_doc)

    # Weekly action plan: replace current week with AI recommendations (or defaults)
    w0, w1 = _week_bounds()
    db.weekly_actions.delete_many({"user_id": ObjectId(uid), "week_start": w0})
    plan_items = bullets if bullets else DEFAULT_ACTIONS
    for text in plan_items[:8]:
        db.weekly_actions.insert_one(
            {
                "user_id": ObjectId(uid),
                "action_text": text[:500],
                "status": "pending",
                "week_start": w0,
                "week_end": w1,
            }
        )

    return GenerateInsightsResponse(
        risk_scores=RiskScores(
            prediabetes_risk=risks["prediabetes_risk"],
            cardiovascular_risk=risks["cardiovascular_risk"],
            metabolic_syndrome_risk=risks["metabolic_syndrome_risk"],
        ),
        ai_summary=summary,
        recommended_actions=bullets,
        stored_insight_id=str(ins.inserted_id),
    )


def _serialize_mongo_value(v: Any) -> Any:
    if isinstance(v, ObjectId):
        return str(v)
    if isinstance(v, datetime):
        return v.isoformat()
    if isinstance(v, dict):
        return {k: _serialize_mongo_value(x) for k, x in v.items()}
    if isinstance(v, list):
        return [_serialize_mongo_value(x) for x in v]
    return v


def _copilot_health_context(db: Database, uid: str) -> dict[str, Any]:
    oid = ObjectId(uid)
    labs = list(db.lab_results.find({"user_id": oid}).sort("date_recorded", -1).limit(30))
    metrics = list(db.health_metrics.find({"user_id": oid}).sort("recorded_at", -1).limit(40))
    records = list(db.medical_records.find({"user_id": oid}).sort("date_uploaded", -1).limit(30))
    insights = list(db.ai_insights.find({"user_id": oid}).sort("created_at", -1).limit(8))

    def clean(doc: dict[str, Any]) -> dict[str, Any]:
        d = dict(doc)
        if "_id" in d:
            d["id"] = str(d.pop("_id"))
        return _serialize_mongo_value(d)

    return {
        "lab_results": [clean(d) for d in labs],
        "health_metrics": [clean(d) for d in metrics],
        "medical_records": [
            {k: v for k, v in clean(d).items() if k != "file_path"}
            for d in records
        ],
        "ai_insights": [clean(d) for d in insights],
    }


@router.get("/copilot/messages", response_model=list[CopilotMessageOut])
def copilot_messages(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    doc = db.copilot_conversations.find_one({"user_id": ObjectId(uid)})
    if not doc or not doc.get("messages"):
        return []
    out: list[CopilotMessageOut] = []
    for m in doc["messages"]:
        out.append(
            CopilotMessageOut(
                role=m["role"],
                content=m["content"],
                created_at=m.get("created_at") or datetime.now(timezone.utc),
            )
        )
    return out


@router.post("/copilot", response_model=CopilotChatResponse)
def copilot_chat(
    body: CopilotChatRequest,
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    oid = ObjectId(uid)
    now = datetime.now(timezone.utc)
    user_msg = body.message.strip()

    doc = db.copilot_conversations.find_one({"user_id": oid})
    messages: list[dict[str, Any]] = list(doc["messages"]) if doc and doc.get("messages") else []

    messages.append({"role": "user", "content": user_msg, "created_at": now})

    history_snippet = [{"role": m["role"], "content": m["content"]} for m in messages[-16:]]
    context_payload = _copilot_health_context(db, uid)
    reply = generate_copilot_reply(
        user_message=user_msg,
        context_payload=context_payload,
        history_snippet=history_snippet[:-1],
    )

    asst_at = datetime.now(timezone.utc)
    messages.append({"role": "assistant", "content": reply, "created_at": asst_at})

    db.copilot_conversations.update_one(
        {"user_id": oid},
        {
            "$set": {
                "user_id": oid,
                "messages": messages,
                "updated_at": asst_at,
            }
        },
        upsert=True,
    )

    return CopilotChatResponse(reply=reply)
