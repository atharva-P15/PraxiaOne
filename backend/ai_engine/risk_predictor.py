"""
Combines clinical heuristics with MED-BERT embeddings for risk probabilities in [0, 1].
"""

from __future__ import annotations

from typing import Any, Optional

import numpy as np

from ai_engine.medbert_model import build_patient_summary, get_medbert_encoder


def _sigmoid(x: float) -> float:
    return float(1.0 / (1.0 + np.exp(-np.clip(x, -20, 20))))


def _structural_risks(
    age: Optional[int],
    cholesterol: Optional[float],
    blood_sugar: Optional[float],
    hba1c: Optional[float],
    bp_sys: Optional[int],
    bp_dia: Optional[int],
    weight: Optional[float],
    height_cm: Optional[float],
) -> dict[str, float]:
    """Heuristic risk scores from guidelines-inspired thresholds (demo, not diagnostic)."""
    age = age or 45
    chol = cholesterol or 180.0
    glucose = blood_sugar or 95.0
    hba1c = hba1c or 5.4
    sys_bp = bp_sys or 118
    dia_bp = bp_dia or 78
    bmi = None
    if weight is not None and height_cm is not None and height_cm > 0:
        bmi = weight / ((height_cm / 100.0) ** 2)
    elif weight is not None:
        bmi = weight / (1.75**2)  # assume average height if missing

    # Prediabetes / glycemic risk
    g_score = 0.0
    if glucose >= 126:
        g_score += 0.45
    elif glucose >= 100:
        g_score += 0.25
    if hba1c >= 6.5:
        g_score += 0.35
    elif hba1c >= 5.7:
        g_score += 0.2
    g_score += _sigmoid((glucose - 100) / 15) * 0.15
    prediabetes = float(np.clip(g_score + (age - 40) / 400, 0, 1))

    # Cardiovascular (simplified)
    c_score = 0.0
    if chol >= 240:
        c_score += 0.35
    elif chol >= 200:
        c_score += 0.2
    if sys_bp >= 140 or dia_bp >= 90:
        c_score += 0.35
    elif sys_bp >= 130 or dia_bp >= 80:
        c_score += 0.2
    c_score += _sigmoid((chol - 180) / 40) * 0.2
    c_score += _sigmoid((sys_bp - 120) / 20) * 0.15
    if age > 55:
        c_score += 0.1
    cardiovascular = float(np.clip(c_score, 0, 1))

    # Metabolic syndrome proxy
    m_score = 0.0
    if bmi and bmi >= 30:
        m_score += 0.35
    elif bmi and bmi >= 25:
        m_score += 0.2
    if sys_bp >= 130 or glucose >= 100 or hba1c >= 5.7:
        m_score += 0.15
    if chol >= 200:
        m_score += 0.1
    metabolic = float(np.clip(m_score + prediabetes * 0.15 + cardiovascular * 0.1, 0, 1))

    return {
        "prediabetes_risk": prediabetes,
        "cardiovascular_risk": cardiovascular,
        "metabolic_syndrome_risk": metabolic,
    }


def _embedding_modulation(embedding: np.ndarray, structural: dict[str, float]) -> dict[str, float]:
    """Small MED-BERT-driven adjustment using projection of embedding (deterministic weights)."""
    rng = np.random.RandomState(42)
    w = rng.standard_normal((3, min(64, embedding.shape[0])))
    slice_e = embedding[: w.shape[1]]
    delta = np.tanh(w @ slice_e) * 0.08
    keys = ["prediabetes_risk", "cardiovascular_risk", "metabolic_syndrome_risk"]
    out = {}
    for i, k in enumerate(keys):
        out[k] = float(np.clip(structural[k] + float(delta[i]), 0.0, 1.0))
    return out


def predict_risks(profile: dict[str, Any]) -> dict[str, float]:
    """
    profile keys: age, gender, cholesterol, blood_sugar, hba1c, weight,
    blood_pressure_systolic, blood_pressure_diastolic, heart_rate, spo2, height_cm (optional)
    """
    summary = build_patient_summary(
        age=profile.get("age"),
        gender=profile.get("gender"),
        cholesterol=profile.get("cholesterol"),
        blood_sugar=profile.get("blood_sugar"),
        hba1c=profile.get("hba1c"),
        weight=profile.get("weight"),
        bp_sys=profile.get("blood_pressure_systolic"),
        bp_dia=profile.get("blood_pressure_diastolic"),
        heart_rate=profile.get("heart_rate"),
        spo2=profile.get("spo2"),
    )
    structural = _structural_risks(
        age=profile.get("age"),
        cholesterol=profile.get("cholesterol"),
        blood_sugar=profile.get("blood_sugar"),
        hba1c=profile.get("hba1c"),
        bp_sys=profile.get("blood_pressure_systolic"),
        bp_dia=profile.get("blood_pressure_diastolic"),
        weight=profile.get("weight"),
        height_cm=profile.get("height_cm"),
    )
    encoder = get_medbert_encoder()
    emb = encoder.encode_text(summary)
    return _embedding_modulation(emb, structural)
