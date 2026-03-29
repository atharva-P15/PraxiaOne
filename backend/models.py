"""Pydantic models for request/response validation."""

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, EmailStr, Field


# --- Auth ---
class UserRegister(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    age: int = Field(..., ge=1, le=120)
    gender: str = Field(..., min_length=1, max_length=50)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserPublic(BaseModel):
    id: str
    name: str
    email: str
    age: int
    gender: str
    created_at: Optional[datetime] = None


# --- Labs ---
class LabResultCreate(BaseModel):
    cholesterol: Optional[float] = Field(None, ge=0, le=1000)
    blood_sugar: Optional[float] = Field(None, ge=0, le=1000)
    blood_pressure_systolic: Optional[int] = Field(None, ge=0, le=300)
    blood_pressure_diastolic: Optional[int] = Field(None, ge=0, le=300)
    hba1c: Optional[float] = Field(None, ge=0, le=20)
    weight: Optional[float] = Field(None, ge=0, le=500)


class LabResultOut(BaseModel):
    id: str
    cholesterol: Optional[float]
    blood_sugar: Optional[float]
    blood_pressure_systolic: Optional[int]
    blood_pressure_diastolic: Optional[int]
    hba1c: Optional[float]
    weight: Optional[float]
    date_recorded: datetime


# --- Health metrics (dashboard widgets) ---
class HealthMetricsUpdate(BaseModel):
    heart_rate: Optional[int] = Field(None, ge=30, le=220)
    blood_pressure_systolic: Optional[int] = Field(None, ge=0, le=300)
    blood_pressure_diastolic: Optional[int] = Field(None, ge=0, le=300)
    blood_sugar: Optional[float] = Field(None, ge=0, le=1000)
    weight: Optional[float] = Field(None, ge=0, le=500)
    spo2: Optional[int] = Field(None, ge=0, le=100)


# --- Records ---
class MedicalRecordOut(BaseModel):
    id: str
    record_name: str
    file_path: str
    date_uploaded: datetime


# --- AI ---
class RiskScores(BaseModel):
    prediabetes_risk: float
    cardiovascular_risk: float
    metabolic_syndrome_risk: float


class GenerateInsightsResponse(BaseModel):
    risk_scores: RiskScores
    ai_summary: str
    recommended_actions: list[str]
    stored_insight_id: Optional[str] = None


# --- Weekly actions ---
class WeeklyActionOut(BaseModel):
    id: str
    action_text: str
    status: Literal["pending", "completed"]
    week_start: datetime
    week_end: datetime


class ActionUpdateBody(BaseModel):
    action_id: str
    status: Literal["pending", "completed"]


# --- Dashboard ---
class DashboardResponse(BaseModel):
    metrics: dict[str, Any]
    recent_labs: list[LabResultOut]
    weekly_actions: list[WeeklyActionOut]
    ai_summary: Optional[str]
    last_insight_at: Optional[datetime] = None
    last_risk_scores: Optional[RiskScores] = None


# --- AI Copilot ---
class CopilotChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=8000)


class CopilotMessageOut(BaseModel):
    role: Literal["user", "assistant"]
    content: str
    created_at: Optional[datetime] = None


class CopilotChatResponse(BaseModel):
    reply: str
