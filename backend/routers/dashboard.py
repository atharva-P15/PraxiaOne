"""GET /dashboard — aggregated dashboard payload."""

from typing import Annotated, Any

from bson import ObjectId
from fastapi import APIRouter, Depends
from pymongo.database import Database

from database import get_db
from deps import get_current_user_id
from models import DashboardResponse, LabResultOut, RiskScores, WeeklyActionOut
from routers.actions import _week_bounds, ensure_weekly_actions
from routers.labs import _lab_out

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardResponse)
def dashboard(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    ensure_weekly_actions(db, uid)
    w0, _ = _week_bounds()

    latest_metric = db.health_metrics.find_one(
        {"user_id": ObjectId(uid)}, sort=[("recorded_at", -1)]
    )
    metrics: dict[str, Any] = {
        "heart_rate": latest_metric.get("heart_rate") if latest_metric else None,
        "blood_pressure_systolic": latest_metric.get("blood_pressure_systolic")
        if latest_metric
        else None,
        "blood_pressure_diastolic": latest_metric.get("blood_pressure_diastolic")
        if latest_metric
        else None,
        "blood_sugar": latest_metric.get("blood_sugar") if latest_metric else None,
        "weight": latest_metric.get("weight") if latest_metric else None,
        "spo2": latest_metric.get("spo2") if latest_metric else None,
    }

    latest_lab = db.lab_results.find_one(
        {"user_id": ObjectId(uid)}, sort=[("date_recorded", -1)]
    )
    if latest_lab:
        if metrics.get("weight") is None and latest_lab.get("weight") is not None:
            metrics["weight"] = latest_lab["weight"]
        if metrics.get("blood_sugar") is None and latest_lab.get("blood_sugar") is not None:
            metrics["blood_sugar"] = latest_lab["blood_sugar"]
        if metrics.get("blood_pressure_systolic") is None:
            metrics["blood_pressure_systolic"] = latest_lab.get("blood_pressure_systolic")
            metrics["blood_pressure_diastolic"] = latest_lab.get("blood_pressure_diastolic")

    recent_labs_cur = (
        db.lab_results.find({"user_id": ObjectId(uid)})
        .sort("date_recorded", -1)
        .limit(10)
    )
    recent_labs = [_lab_out(d) for d in recent_labs_cur]

    insight = db.ai_insights.find_one({"user_id": ObjectId(uid)}, sort=[("created_at", -1)])
    ai_summary = insight.get("ai_summary") if insight else None
    last_insight_at = insight.get("created_at") if insight else None
    last_risk_scores = None
    if insight and insight.get("risk_scores"):
        rs = insight["risk_scores"]
        last_risk_scores = RiskScores(
            prediabetes_risk=rs.get("prediabetes_risk", 0),
            cardiovascular_risk=rs.get("cardiovascular_risk", 0),
            metabolic_syndrome_risk=rs.get("metabolic_syndrome_risk", 0),
        )

    actions_cur = db.weekly_actions.find(
        {"user_id": ObjectId(uid), "week_start": w0}
    ).sort("action_text", 1)
    weekly_actions = [
        WeeklyActionOut(
            id=str(d["_id"]),
            action_text=d["action_text"],
            status=d["status"],
            week_start=d["week_start"],
            week_end=d["week_end"],
        )
        for d in actions_cur
    ]

    # Trend series for charts (labs + metrics)
    trend_labs = list(
        db.lab_results.find({"user_id": ObjectId(uid)}).sort("date_recorded", 1).limit(100)
    )
    trend_metrics = list(
        db.health_metrics.find({"user_id": ObjectId(uid)}).sort("recorded_at", 1).limit(100)
    )

    metrics["trends"] = {
        "labs": [
            {
                "date": d["date_recorded"].isoformat(),
                "blood_sugar": d.get("blood_sugar"),
                "cholesterol": d.get("cholesterol"),
                "weight": d.get("weight"),
                "blood_pressure_systolic": d.get("blood_pressure_systolic"),
                "blood_pressure_diastolic": d.get("blood_pressure_diastolic"),
            }
            for d in trend_labs
        ],
        "vitals": [
            {
                "date": d["recorded_at"].isoformat(),
                "blood_sugar": d.get("blood_sugar"),
                "weight": d.get("weight"),
                "blood_pressure_systolic": d.get("blood_pressure_systolic"),
                "blood_pressure_diastolic": d.get("blood_pressure_diastolic"),
            }
            for d in trend_metrics
        ],
    }

    return DashboardResponse(
        metrics=metrics,
        recent_labs=recent_labs,
        weekly_actions=weekly_actions,
        ai_summary=ai_summary,
        last_insight_at=last_insight_at,
        last_risk_scores=last_risk_scores,
    )
