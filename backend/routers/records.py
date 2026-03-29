"""Medical record file upload and management."""

import os
import re
import uuid
from datetime import datetime, timezone
from typing import Annotated

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pymongo.database import Database

from database import get_db, get_settings
from deps import get_current_user_id
from models import MedicalRecordOut

router = APIRouter(prefix="/records", tags=["records"])

SAFE_NAME = re.compile(r"[^a-zA-Z0-9._-]")


def _upload_dir() -> str:
    base = get_settings().uploads_dir
    os.makedirs(base, exist_ok=True)
    return base


@router.post("/upload", response_model=MedicalRecordOut)
async def upload_record(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
    file: UploadFile = File(...),
    record_name: str | None = Form(None),
):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename")
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".gif"}:
        raise HTTPException(status_code=400, detail="Supported: PDF, PNG, JPG, JPEG, WEBP, GIF")
    safe = SAFE_NAME.sub("_", file.filename)[:120]
    unique = f"{uid}_{uuid.uuid4().hex[:10]}_{safe}"
    path = os.path.join(_upload_dir(), unique)
    content = await file.read()
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 15MB)")
    with open(path, "wb") as f:
        f.write(content)
    name = record_name.strip() if record_name else file.filename
    doc = {
        "user_id": ObjectId(uid),
        "record_name": name[:500],
        "file_path": path,
        "date_uploaded": datetime.now(timezone.utc),
    }
    res = db.medical_records.insert_one(doc)
    doc["_id"] = res.inserted_id
    return MedicalRecordOut(
        id=str(doc["_id"]),
        record_name=doc["record_name"],
        file_path=doc["file_path"],
        date_uploaded=doc["date_uploaded"],
    )


@router.get("", response_model=list[MedicalRecordOut])
def list_records(
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    cur = db.medical_records.find({"user_id": ObjectId(uid)}).sort("date_uploaded", -1)
    return [
        MedicalRecordOut(
            id=str(d["_id"]),
            record_name=d["record_name"],
            file_path=d["file_path"],
            date_uploaded=d["date_uploaded"],
        )
        for d in cur
    ]


@router.delete("/{record_id}")
def delete_record(
    record_id: str,
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    try:
        oid = ObjectId(record_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid id")
    doc = db.medical_records.find_one({"_id": oid, "user_id": ObjectId(uid)})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    fp = doc.get("file_path")
    db.medical_records.delete_one({"_id": oid})
    if fp and os.path.isfile(fp):
        try:
            os.remove(fp)
        except OSError:
            pass
    return {"detail": "Deleted"}


@router.get("/{record_id}/file")
def download_record(
    record_id: str,
    db: Annotated[Database, Depends(get_db)],
    uid: Annotated[str, Depends(get_current_user_id)],
):
    try:
        oid = ObjectId(record_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid id")
    doc = db.medical_records.find_one({"_id": oid, "user_id": ObjectId(uid)})
    if not doc:
        raise HTTPException(status_code=404, detail="Not found")
    path = doc["file_path"]
    if not os.path.isfile(path):
        raise HTTPException(status_code=404, detail="File missing on server")
    return FileResponse(path, filename=doc.get("record_name", "record"))
