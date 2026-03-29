"""Gemini-powered health copilot replies from user context."""

from __future__ import annotations

import json
import logging
from typing import Any

import google.generativeai as genai

from database import get_settings

logger = logging.getLogger(__name__)


def _configured() -> bool:
    key = get_settings().gemini_api_key
    return bool(key and key.strip())


def generate_copilot_reply(
    *,
    user_message: str,
    context_payload: dict[str, Any],
    history_snippet: list[dict[str, str]],
) -> str:
    """
    Returns assistant reply. Falls back to a static message if Gemini is unavailable.
    """
    if _configured():
        try:
            genai.configure(api_key=get_settings().gemini_api_key)
            model = genai.GenerativeModel("gemini-1.5-flash")
            prompt = _build_prompt(user_message=user_message, context_payload=context_payload, history_snippet=history_snippet)
            resp = model.generate_content(
                prompt,
                generation_config={"temperature": 0.35, "max_output_tokens": 2048},
            )
            text = (resp.text or "").strip()
            if text:
                return text
        except Exception as e:
            logger.warning("Copilot Gemini call failed: %s — using fallback.", e)

    return _fallback_reply(user_message)


def _build_prompt(
    *,
    user_message: str,
    context_payload: dict[str, Any],
    history_snippet: list[dict[str, str]],
) -> str:
    ctx_json = json.dumps(context_payload, indent=2, default=str)[:24000]
    hist_lines = ""
    if history_snippet:
        hist_lines = "\n".join(f'{m["role"].upper()}: {m["content"][:1500]}' for m in history_snippet[-8:])
    return f"""You are PraxiaOne AI Health Copilot — an educational assistant helping users understand their stored health data.

Rules:
- Provide general wellness education and suggestions to discuss with a clinician. You are NOT providing medical diagnosis or treatment.
- Base answers on the user health context below when relevant. If data is missing, say so briefly.
- Be concise (2-6 short paragraphs or bullet list), supportive, and actionable.

User health context (JSON):
{ctx_json}

Recent conversation (most recent last):
{hist_lines if hist_lines else "(none)"}

User question:
{user_message}

Respond as a health assistant providing educational guidance, not medical diagnosis."""


def _fallback_reply(user_message: str) -> str:
    return (
        "I'm running in fallback mode (Gemini API key missing or request failed). "
        f"You asked: “{user_message[:200]}”. "
        "Add a valid GEMINI_API_KEY on the server for full AI answers grounded in your labs, vitals, and records."
    )
