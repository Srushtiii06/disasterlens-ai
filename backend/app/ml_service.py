"""ML prediction service wrapping the 6 trained Scikit-learn models."""
from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from train_models import (
    CLASS_DISPLAY,
    CLASS_ORDER,
    FEATURE_COLUMNS,
    MODELS_DIR,
    train_all_models,
)

SEVERITY_INDEX = {
    "no_damage": 12.0,
    "minor_damage": 38.0,
    "major_damage": 70.0,
    "destroyed": 95.0,
}

CLASS_EXPLANATIONS = {
    "no_damage": "Surface brightness, texture stability, edge density, and structural area retention closely match an intact baseline.",
    "minor_damage": "Moderate localized shifts in brightness or surface texture suggest light, repairable damage with most structure preserved.",
    "major_damage": "Significant luminance drop, elevated texture/edge disruption, and reduced structural area indicate severe partial damage.",
    "destroyed": "Extreme brightness loss, heavy edge/texture fragmentation, and sharp structural area reduction indicate near-total loss.",
}


class MLService:
    def __init__(self) -> None:
        self.metadata: dict[str, Any] = {}
        self.scaler = None
        self.models: dict[str, Any] = {}
        self.model_info: dict[str, dict[str, Any]] = {}
        self.load_or_train()

    def load_or_train(self) -> None:
        meta_path = MODELS_DIR / "metadata.json"
        scaler_path = MODELS_DIR / "scaler.joblib"
        if not meta_path.exists() or not scaler_path.exists():
            train_all_models()

        with open(meta_path, "r", encoding="utf-8") as f:
            self.metadata = json.load(f)

        self.scaler = joblib.load(scaler_path)
        self.models = {}
        self.model_info = {}
        for m in self.metadata["models"]:
            key = m["key"]
            model_path = MODELS_DIR / f"{key}.joblib"
            if not model_path.exists():
                train_all_models()
                with open(meta_path, "r", encoding="utf-8") as f:
                    self.metadata = json.load(f)
                self.scaler = joblib.load(scaler_path)
            self.models[key] = joblib.load(model_path)
            self.model_info[key] = m

    def predict_all(self, features: dict[str, float], selected_key: str = "logistic_regression") -> dict[str, Any]:
        if selected_key not in self.models:
            selected_key = "logistic_regression"

        clean_features = {
            "pre_brightness": float(features["pre_brightness"]),
            "post_brightness": float(features["post_brightness"]),
            "brightness_diff": float(features["post_brightness"]) - float(features["pre_brightness"]),
            "texture_change": float(features["texture_change"]),
            "edge_density": float(features["edge_density"]),
            "area_ratio": float(features["area_ratio"]),
        }

        row_df = pd.DataFrame([clean_features], columns=FEATURE_COLUMNS)
        row_scaled = self.scaler.transform(row_df)

        all_results = []
        selected_result = None

        for m in self.metadata["models"]:
            key = m["key"]
            estimator = self.models[key]
            X_in = row_scaled if m["uses_scaling"] else row_df

            pred_class = str(estimator.predict(X_in)[0])
            probs = None
            confidence = None

            if hasattr(estimator, "predict_proba"):
                raw_probs = estimator.predict_proba(X_in)[0]
                classes = [str(c) for c in estimator.classes_]
                prob_map = {cls: round(float(p), 4) for cls, p in zip(classes, raw_probs)}
                probs = {cls: prob_map.get(cls, 0.0) for cls in CLASS_ORDER}
                confidence = round(float(probs[pred_class]), 4)

            entry = {
                "key": key,
                "name": m["name"],
                "accuracy": m["accuracy"],
                "predicted_class": pred_class,
                "predicted_label": CLASS_DISPLAY[pred_class],
                "confidence": confidence,
                "probabilities": probs,
            }
            all_results.append(entry)
            if key == selected_key:
                selected_result = entry

        # Calculate model consensus
        votes: dict[str, int] = {}
        for r in all_results:
            votes[r["predicted_class"]] = votes.get(r["predicted_class"], 0) + 1
        consensus_class = max(votes.items(), key=lambda kv: kv[1])[0]
        consensus_count = votes[consensus_class]

        return {
            "features": {k: round(v, 4) for k, v in clean_features.items()},
            "selected": selected_result,
            "all_models": all_results,
            "consensus": {
                "class": consensus_class,
                "label": CLASS_DISPLAY[consensus_class],
                "votes": consensus_count,
                "total_models": len(all_results),
            },
            "severity_score": SEVERITY_INDEX[selected_result["predicted_class"]],
            "summary": (
                f"{selected_result['name']} classifies this feature profile as "
                f"{CLASS_DISPLAY[selected_result['predicted_class']]}"
                + (f" ({selected_result['confidence'] * 100:.1f}% model probability)" if selected_result["confidence"] is not None else "")
                + f". {consensus_count}/{len(all_results)} models agree on {CLASS_DISPLAY[consensus_class]}."
            ),
            "explanation": CLASS_EXPLANATIONS[selected_result["predicted_class"]],
        }
