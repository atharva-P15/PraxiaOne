"""
MED-BERT / PubMed-BERT encoder for clinical text derived from structured health data.
Uses microsoft/BiomedNLP-PubMedBERT-base-uncased-abstract-fulltext when torch+transformers are installed.
"""

from __future__ import annotations

import logging
from functools import lru_cache
from typing import Optional

import numpy as np

logger = logging.getLogger(__name__)

MODEL_NAME = "microsoft/BiomedNLP-PubMedBERT-base-uncased-abstract-fulltext"


class MedBERTEncoder:
    """Lazy-loaded biomedical BERT for patient-summary embeddings."""

    def __init__(self) -> None:
        self._tokenizer = None
        self._model = None
        self._device = None
        self._load_error: Optional[str] = None

    def _ensure_loaded(self) -> bool:
        if self._load_error:
            return False
        if self._model is not None and self._tokenizer is not None:
            return True
        try:
            import torch
            from transformers import AutoModel, AutoTokenizer

            self._device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
            self._tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
            self._model = AutoModel.from_pretrained(MODEL_NAME)
            self._model.to(self._device)
            self._model.eval()
            return True
        except Exception as e:
            self._load_error = str(e)
            logger.warning(
                "MedBERT load failed (install requirements-ai.txt for full model): %s",
                e,
            )
            return False

    def encode_text(self, text: str) -> np.ndarray:
        """
        Returns L2-normalized pooled embedding (768,) or deterministic hash embedding if model unavailable.
        """
        if not text or not text.strip():
            return np.zeros(768, dtype=np.float32)

        if self._ensure_loaded() and self._tokenizer is not None and self._model is not None:
            import torch

            with torch.inference_mode():
                inputs = self._tokenizer(
                    text[:8000],
                    return_tensors="pt",
                    truncation=True,
                    max_length=512,
                    padding=True,
                )
                inputs = {k: v.to(self._device) for k, v in inputs.items()}
                out = self._model(**inputs)
                hidden = out.last_hidden_state
                mask = inputs["attention_mask"].unsqueeze(-1).float()
                pooled = (hidden * mask).sum(dim=1) / mask.sum(dim=1).clamp(min=1e-6)
                vec = pooled.squeeze(0).cpu().numpy().astype(np.float32)
            norm = np.linalg.norm(vec)
            if norm > 1e-6:
                vec = vec / norm
            return vec

        return _fallback_embedding(text)


@lru_cache(maxsize=1)
def get_medbert_encoder() -> MedBERTEncoder:
    return MedBERTEncoder()


def _fallback_embedding(text: str) -> np.ndarray:
    """Reproducible 768-d vector from text when transformers model is unavailable."""
    rng = np.random.RandomState(abs(hash(text)) % (2**32))
    vec = rng.standard_normal(768).astype(np.float32)
    vec /= np.linalg.norm(vec) + 1e-8
    return vec


def build_patient_summary(
    age: Optional[int],
    gender: Optional[str],
    cholesterol: Optional[float],
    blood_sugar: Optional[float],
    hba1c: Optional[float],
    weight: Optional[float],
    bp_sys: Optional[int],
    bp_dia: Optional[int],
    heart_rate: Optional[int],
    spo2: Optional[int],
) -> str:
    parts = [
        "Clinical summary.",
        f"Age {age if age is not None else 'unknown'} years.",
        f"Sex {gender or 'unspecified'}.",
    ]
    if cholesterol is not None:
        parts.append(f"Total cholesterol {cholesterol} mg/dL.")
    if blood_sugar is not None:
        parts.append(f"Fasting glucose {blood_sugar} mg/dL.")
    if hba1c is not None:
        parts.append(f"HbA1c {hba1c}%.")
    if weight is not None:
        parts.append(f"Weight {weight} kg.")
    if bp_sys is not None and bp_dia is not None:
        parts.append(f"Blood pressure {bp_sys}/{bp_dia} mmHg.")
    if heart_rate is not None:
        parts.append(f"Heart rate {heart_rate} bpm.")
    if spo2 is not None:
        parts.append(f"SpO2 {spo2}%.")
    return " ".join(parts)
