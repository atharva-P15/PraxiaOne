"""Health metrics time series for dashboard widgets and trends."""

from datetime import datetime, timezone
from typing import Annotated

from bson import ObjectId
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from pymongo.database import Database

from database import get_db
from deps import get_current_user_id

router = APIRouter(prefix="/metrics", tags=["metrics"])


class HealthMetricCreate(BaseModel):
    heart_rate: int | None = Field(None, ge=30, le=220)
    blood_pressure_systolic: int | None = Field(None, ge=0, le=300)
    blood_pressure_diastolic: int | None = Field(None, ge=0, le=300)
    blood_sugar: float | None = Field(None, ge=0, le=1000)
    weight: float | None = Field(None, ge=0, le=500)
    spo2: int | None = Field(None, ge=0, le=100)


@router.post("/log")
def log_metric(
    body: HealthMetricCreate,
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    doc = {
        "user_id": ObjectId(uid),
        "heart_rate": body.heart_rate,
        "blood_pressure_systolic": body.blood_pressure_systolic,
        "blood_pressure_diastolic": body.blood_pressure_diastolic,
        "blood_sugar": body.blood_sugar,
        "weight": body.weight,
        "spo2": body.spo2,
        "recorded_at": datetime.now(timezone.utc),
    }
    db.health_metrics.insert_one(doc)
    return {"detail": "Recorded"}
