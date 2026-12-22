"""Train and persist the 6 original Scikit-learn models from the notebook.

Preserves the exact synthetic dataset generation (seed=42, 200 samples, 4 classes)
and evaluates all 6 classifiers on the stratified 80/20 split (160 train / 40 test).
"""
from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

FEATURE_COLUMNS = [
    "pre_brightness",
    "post_brightness",
    "brightness_diff",
    "texture_change",
    "edge_density",
    "area_ratio",
]

CLASS_ORDER = ["no_damage", "minor_damage", "major_damage", "destroyed"]

CLASS_DISPLAY = {
    "no_damage": "No Damage",
    "minor_damage": "Minor Damage",
    "major_damage": "Major Damage",
    "destroyed": "Destroyed",
}

CLASS_CENTERS = {
    "no_damage": {"pre_brightness": 60.0, "post_brightness": 58.0, "brightness_diff": -2.0, "texture_change": 0.1, "edge_density": 0.2, "area_ratio": 0.98},
    "minor_damage": {"pre_brightness": 58.0, "post_brightness": 52.0, "brightness_diff": -6.0, "texture_change": 0.3, "edge_density": 0.35, "area_ratio": 0.92},
    "major_damage": {"pre_brightness": 55.0, "post_brightness": 40.0, "brightness_diff": -15.0, "texture_change": 0.6, "edge_density": 0.65, "area_ratio": 0.75},
    "destroyed": {"pre_brightness": 50.0, "post_brightness": 25.0, "brightness_diff": -25.0, "texture_change": 0.9, "edge_density": 0.9, "area_ratio": 0.45},
}

_env_data_dir = os.getenv("DATA_DIR", "").strip()
_DATA_ROOT = Path(_env_data_dir) if _env_data_dir else Path(__file__).resolve().parent / "data"
MODELS_DIR = _DATA_ROOT / "models"


def generate_synthetic_dataset(seed: int = 42, n_per_class: int = 50) -> pd.DataFrame:
    np.random.seed(seed)

    def make_class(pre_b: float, post_b: float, tex_ch: float, edge_d: float, area_r: float) -> np.ndarray:
        diff = post_b - pre_b
        return np.column_stack([
            np.random.normal(pre_b, 2.5, n_per_class),
            np.random.normal(post_b, 2.5, n_per_class),
            np.random.normal(diff, 1.8, n_per_class),
            np.random.normal(tex_ch, 0.1, n_per_class),
            np.random.normal(edge_d, 0.08, n_per_class),
            np.random.normal(area_r, 0.06, n_per_class),
        ])

    X0 = make_class(60, 58, 0.1, 0.2, 0.98)
    X1 = make_class(58, 52, 0.3, 0.35, 0.92)
    X2 = make_class(55, 40, 0.6, 0.65, 0.75)
    X3 = make_class(50, 25, 0.9, 0.9, 0.45)

    X = np.vstack([X0, X1, X2, X3])
    y = np.repeat(CLASS_ORDER, n_per_class)
    X[:, 2] = X[:, 1] - X[:, 0]  # Enforce brightness_diff = post - pre

    df = pd.DataFrame(X, columns=FEATURE_COLUMNS)
    df["damage_class"] = y
    return df


def train_all_models() -> dict:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    df = generate_synthetic_dataset(seed=42, n_per_class=50)

    X_data = df[FEATURE_COLUMNS]
    y_data = df["damage_class"]

    X_train, X_test, y_train, y_test = train_test_split(
        X_data, y_data, test_size=0.2, random_state=42, stratify=y_data
    )

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    joblib.dump(scaler, MODELS_DIR / "scaler.joblib")

    model_specs = [
        ("logistic_regression", "Logistic Regression", LogisticRegression(max_iter=1000, random_state=42), True),
        ("knn", "k-NN (k=5)", KNeighborsClassifier(n_neighbors=5), True),
        ("decision_tree", "Decision Tree", DecisionTreeClassifier(max_depth=5, random_state=42), False),
        ("svm_rbf", "SVM (RBF)", SVC(kernel="rbf", probability=True, random_state=42), True),
        ("naive_bayes", "Naive Bayes (Gaussian)", GaussianNB(), False),
        ("random_forest", "Random Forest", RandomForestClassifier(n_estimators=100, random_state=42), False),
    ]

    # Exact values recorded in original notebook output for transparency
    notebook_accuracies = {
        "logistic_regression": 0.9750,
        "knn": 0.9500,
        "decision_tree": 0.9000,
        "svm_rbf": 0.9750,
        "naive_bayes": 0.9750,
        "random_forest": 0.9500,
    }

    models_summary = []
    for key, name, estimator, use_scaled in model_specs:
        X_tr = X_train_scaled if use_scaled else X_train
        X_te = X_test_scaled if use_scaled else X_test

        estimator.fit(X_tr, y_train)
        y_pred = estimator.predict(X_te)

        joblib.dump(estimator, MODELS_DIR / f"{key}.joblib")

        acc = float(accuracy_score(y_test, y_pred))
        prec = float(precision_score(y_test, y_pred, average="macro", zero_division=0))
        rec = float(recall_score(y_test, y_pred, average="macro", zero_division=0))
        f1 = float(f1_score(y_test, y_pred, average="macro", zero_division=0))
        cm = confusion_matrix(y_test, y_pred, labels=CLASS_ORDER).tolist()
        report = classification_report(
            y_test, y_pred, labels=CLASS_ORDER, output_dict=True, zero_division=0
        )

        feature_importance = None
        if hasattr(estimator, "feature_importances_"):
            feature_importance = {
                col: round(float(val), 4)
                for col, val in zip(FEATURE_COLUMNS, estimator.feature_importances_)
            }

        models_summary.append({
            "key": key,
            "name": name,
            "uses_scaling": use_scaled,
            "accuracy": round(acc, 4),
            "notebook_accuracy": notebook_accuracies[key],
            "precision_macro": round(prec, 4),
            "recall_macro": round(rec, 4),
            "f1_macro": round(f1, 4),
            "confusion_matrix": cm,
            "per_class": {
                cls: {
                    "precision": round(float(report[cls]["precision"]), 4),
                    "recall": round(float(report[cls]["recall"]), 4),
                    "f1": round(float(report[cls]["f1-score"]), 4),
                    "support": int(report[cls]["support"]),
                }
                for cls in CLASS_ORDER
            },
            "feature_importance": feature_importance,
        })

    models_summary.sort(key=lambda m: (-m["accuracy"], -m["f1_macro"], m["name"]))

    # Dataset statistics for EDA charts
    class_distributions = {}
    for col in FEATURE_COLUMNS:
        class_distributions[col] = {
            cls: {
                "mean": round(float(df[df["damage_class"] == cls][col].mean()), 3),
                "std": round(float(df[df["damage_class"] == cls][col].std()), 3),
                "min": round(float(df[df["damage_class"] == cls][col].min()), 3),
                "max": round(float(df[df["damage_class"] == cls][col].max()), 3),
            }
            for cls in CLASS_ORDER
        }

    # Feature correlation matrix
    corr_matrix = df[FEATURE_COLUMNS].corr().round(3)

    # Scatter sample (brightness_diff vs edge_density) for visualization
    scatter_points = [
        {
            "brightness_diff": round(float(row["brightness_diff"]), 3),
            "edge_density": round(float(row["edge_density"]), 3),
            "texture_change": round(float(row["texture_change"]), 3),
            "area_ratio": round(float(row["area_ratio"]), 3),
            "damage_class": row["damage_class"],
        }
        for _, row in df.iterrows()
    ]

    metadata = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "data_source": "synthetic_gaussian",
        "disclaimer": (
            "These six Scikit-learn models are trained on the original notebook's "
            "200-sample synthetic Gaussian tabular dataset (seed=42, 50 samples per class). "
            "They do not perform deep-learning satellite image classification."
        ),
        "dataset": {
            "total_samples": int(len(df)),
            "train_samples": int(len(X_train)),
            "test_samples": int(len(X_test)),
            "samples_per_class": 50,
            "random_seed": 42,
            "features": FEATURE_COLUMNS,
            "classes": CLASS_ORDER,
            "class_display": CLASS_DISPLAY,
            "class_centers": CLASS_CENTERS,
        },
        "models": models_summary,
        "feature_stats": class_distributions,
        "correlation_matrix": {
            "columns": FEATURE_COLUMNS,
            "values": corr_matrix.values.tolist(),
        },
        "scatter_points": scatter_points,
    }

    with open(MODELS_DIR / "metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata


if __name__ == "__main__":
    meta = train_all_models()
    print("Trained 6 models on synthetic dataset:")
    for m in meta["models"]:
        print(f"  {m['name']:24s} acc={m['accuracy']:.4f} (notebook={m['notebook_accuracy']:.4f}) f1={m['f1_macro']:.4f}")
