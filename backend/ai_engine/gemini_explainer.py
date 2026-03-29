"""Gemini API: natural language summary and bullet recommendations from risk scores."""

from __future__ import annotations

import logging
from typing import Any

import google.generativeai as genai

from database import get_settings

logger = logging.getLogger(__name__)


def _client_configured() -> bool:
    key = get_settings().gemini_api_key
    return bool(key and key.strip())


def generate_insights_text(risks: dict[str, float], profile: dict[str, Any]) -> tuple[str, list[str]]:
    """
    Returns (ai_summary paragraph, bullet recommendations).
    Falls back to template text if GEMINI_API_KEY is unset or API errors.
    """
    if _client_configured():
        try:
            genai.configure(api_key=get_settings().gemini_api_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            prompt = _build_prompt(risks, profile)
            resp = model.generate_content(
                prompt,
                generation_config={"temperature": 0.4, "max_output_tokens": 1024},
            )
            text = (resp.text or "").strip()
            summary, bullets = _parse_response(text)
            if summary and bullets:
                return summary, bullets
        except Exception as e:
            logger.warning("Gemini call failed: %s — using fallback.", e)

    return _fallback_text(risks, profile)


def _build_prompt(risks: dict[str, float], profile: dict[str, Any]) -> str:
    return f"""You are a preventive health assistant. Based on these model-estimated risk probabilities (0-1, not a diagnosis) and patient context, write:
1) A short paragraph "AI Health Summary" (2-4 sentences), calm and actionable.
2) Exactly 4-6 bullet lines starting with "• " under "Recommended Actions".

Prediabetes risk: {risks.get('prediabetes_risk', 0):.2f}
Cardiovascular risk: {risks.get('cardiovascular_risk', 0):.2f}
Metabolic syndrome risk: {risks.get('metabolic_syndrome_risk', 0):.2f}

Context: age {profile.get('age')}, gender {profile.get('gender')}
Recent labs if any — cholesterol mg/dL: {profile.get('cholesterol')}, glucose: {profile.get('blood_sugar')}, HbA1c: {profile.get('hba1c')}, BP: {profile.get('blood_pressure_systolic')}/{profile.get('blood_pressure_diastolic')}.

Format exactly:
AI Health Summary
<paragraph>

Recommended Actions
• ...
• ...
"""


def _parse_response(text: str) -> tuple[str, list[str]]:
    summary = ""
    bullets: list[str] = []
    lower = text.lower()
    idx_summary = lower.find("ai health summary")
    idx_rec = lower.find("recommended actions")
    if idx_summary != -1 and idx_rec != -1:
        block = text[idx_summary:idx_rec]
        lines = [ln.strip() for ln in block.splitlines() if ln.strip()]
        if len(lines) > 1:
            summary = " ".join(lines[1:])
    if idx_rec != -1:
        rest = text[idx_rec:]
        for ln in rest.splitlines():
            ln = ln.strip()
            if ln.startswith("•") or ln.startswith("-"):
                bullets.append(ln.lstrip("•- ").strip())
            elif ln and not ln.lower().startswith("recommended"):
                if bullets:
                    break
    return summary.strip(), bullets[:8]


def _fallback_text(risks: dict[str, float], profile: dict[str, Any]) -> tuple[str, list[str]]:
    p = risks.get("prediabetes_risk", 0)
    c = risks.get("cardiovascular_risk", 0)
    m = risks.get("metabolic_syndrome_risk", 0)
    summary = (
        f"Your profile suggests moderate preventive focus: estimated prediabetes-related risk {p:.2f}, "
        f"cardiovascular {c:.2f}, and metabolic clustering {m:.2f}. These scores guide lifestyle steps—not a diagnosis. "
        f"Discuss significant changes with your clinician."
    )
    bullets = [
        "Walk at least 7000 steps daily",
        "Reduce late-night meals",
        "Maintain a consistent sleep schedule",
        "Exercise 30 minutes most days",
        "Limit added sugars and ultra-processed foods",
    ]
    if c > 0.45:
        bullets.append("Monitor blood pressure weekly if advised by your doctor")
    if p > 0.5:
        bullets.append("Track fasting glucose or HbA1c per your care plan")
    return summary, bullets[:6]
