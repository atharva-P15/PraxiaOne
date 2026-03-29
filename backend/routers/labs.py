"""Lab results CRUD and history."""

from datetime import datetime, timezone
from typing import Annotated

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from database import get_db
from deps import get_current_user_id
from models import LabResultCreate, LabResultOut

router = APIRouter(prefix="/labs", tags=["labs"])


def _lab_out(doc: dict) -> LabResultOut:
    return LabResultOut(
        id=str(doc["_id"]),
        cholesterol=doc.get("cholesterol"),
        blood_sugar=doc.get("blood_sugar"),
        blood_pressure_systolic=doc.get("blood_pressure_systolic"),
        blood_pressure_diastolic=doc.get("blood_pressure_diastolic"),
        hba1c=doc.get("hba1c"),
        weight=doc.get("weight"),
        date_recorded=doc["date_recorded"],
    )


@router.post("/add", response_model=LabResultOut)
def add_labs(
    body: LabResultCreate,
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    doc = {
        "user_id": ObjectId(uid),
        "cholesterol": body.cholesterol,
        "blood_sugar": body.blood_sugar,
        "blood_pressure_systolic": body.blood_pressure_systolic,
        "blood_pressure_diastolic": body.blood_pressure_diastolic,
        "hba1c": body.hba1c,
        "weight": body.weight,
        "date_recorded": datetime.now(timezone.utc),
    }
    res = db.lab_results.insert_one(doc)
    doc["_id"] = res.inserted_id
    return _lab_out(doc)


@router.get("", response_model=list[LabResultOut])
def list_labs(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
    limit: int = 200,
):
    cur = (
        db.lab_results.find({"user_id": ObjectId(uid)})
        .sort("date_recorded", -1)
        .limit(limit)
    )
    return [_lab_out(d) for d in cur]
