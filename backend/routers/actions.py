"""Weekly preventive actions: GET /actions, POST /actions/update"""

from datetime import datetime, timedelta, timezone
from typing import Annotated

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from database import get_db
from deps import get_current_user_id
from models import ActionUpdateBody, WeeklyActionOut

router = APIRouter(prefix="/actions", tags=["actions"])


def _week_bounds(now: datetime | None = None) -> tuple[datetime, datetime]:
    now = now or datetime.now(timezone.utc)
    start = now - timedelta(days=now.weekday())
    start = start.replace(hour=0, minute=0, second=0, microsecond=0)
    end = start + timedelta(days=7) - timedelta(microseconds=1)
    return start, end


def _action_out(doc: dict) -> WeeklyActionOut:
    return WeeklyActionOut(
        id=str(doc["_id"]),
        action_text=doc["action_text"],
        status=doc["status"],
        week_start=doc["week_start"],
        week_end=doc["week_end"],
    )


DEFAULT_ACTIONS = [
    "Walk 7500 steps daily",
    "Sleep before 11 PM",
    "Reduce sugar intake",
    "Exercise 30 minutes daily",
    "Drink water consistently through the day",
]


def ensure_weekly_actions(db: Database, uid: str) -> None:
    w0, w1 = _week_bounds()
    count = db.weekly_actions.count_documents(
        {"user_id": ObjectId(uid), "week_start": w0}
    )
    if count > 0:
        return
    for text in DEFAULT_ACTIONS:
        db.weekly_actions.insert_one(
            {
                "user_id": ObjectId(uid),
                "action_text": text,
                "status": "pending",
                "week_start": w0,
                "week_end": w1,
            }
        )


@router.get("", response_model=list[WeeklyActionOut])
def list_actions(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    ensure_weekly_actions(db, uid)
    w0, _ = _week_bounds()
    cur = db.weekly_actions.find({"user_id": ObjectId(uid), "week_start": w0}).sort(
        "action_text", 1
    )
    return [_action_out(d) for d in cur]


@router.post("/update")
def update_action(
    body: ActionUpdateBody,
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    try:
        oid = ObjectId(body.action_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid action id")
    res = db.weekly_actions.update_one(
        {"_id": oid, "user_id": ObjectId(uid)},
        {"$set": {"status": body.status}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Action not found")
    return {"detail": "Updated"}
