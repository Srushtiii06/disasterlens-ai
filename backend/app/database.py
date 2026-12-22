"""SQLite persistence layer for DisasterLens AI analysis history."""
from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterator

_env_data_dir = os.getenv("DATA_DIR", "").strip()
DATA_DIR = Path(_env_data_dir) if _env_data_dir else Path(__file__).resolve().parent.parent / "data"
DB_PATH = DATA_DIR / "disasterlens.db"


@contextmanager
def get_conn() -> Iterator[sqlite3.Connection]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_conn() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                title TEXT NOT NULL,
                location TEXT DEFAULT '',
                disaster_type TEXT DEFAULT 'General',
                mode TEXT NOT NULL,
                model_key TEXT NOT NULL,
                model_name TEXT NOT NULL,
                predicted_class TEXT NOT NULL,
                confidence REAL,
                severity_score REAL,
                summary TEXT NOT NULL,
                explanation TEXT NOT NULL,
                data_disclaimer TEXT NOT NULL,
                features_json TEXT NOT NULL,
                probabilities_json TEXT,
                all_models_json TEXT,
                image_metrics_json TEXT,
                before_image_path TEXT,
                after_image_path TEXT,
                diff_image_path TEXT,
                notes TEXT DEFAULT ''
            )
            """
        )


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    d = dict(row)
    d["features"] = json.loads(d.pop("features_json") or "{}")
    d["probabilities"] = json.loads(d.pop("probabilities_json")) if d.get("probabilities_json") else None
    d.pop("probabilities_json", None)
    d["all_models"] = json.loads(d.pop("all_models_json")) if d.get("all_models_json") else None
    d.pop("all_models_json", None)
    d["image_metrics"] = json.loads(d.pop("image_metrics_json")) if d.get("image_metrics_json") else None
    d.pop("image_metrics_json", None)
    return d


def create_analysis(record: dict[str, Any]) -> dict[str, Any]:
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO analyses (
                created_at, title, location, disaster_type, mode,
                model_key, model_name, predicted_class, confidence,
                severity_score, summary, explanation, data_disclaimer,
                features_json, probabilities_json, all_models_json,
                image_metrics_json, before_image_path, after_image_path,
                diff_image_path, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                record["created_at"],
                record["title"],
                record.get("location", ""),
                record.get("disaster_type", "General"),
                record["mode"],
                record["model_key"],
                record["model_name"],
                record["predicted_class"],
                record.get("confidence"),
                record.get("severity_score"),
                record["summary"],
                record["explanation"],
                record["data_disclaimer"],
                json.dumps(record.get("features", {})),
                json.dumps(record.get("probabilities")) if record.get("probabilities") is not None else None,
                json.dumps(record.get("all_models")) if record.get("all_models") is not None else None,
                json.dumps(record.get("image_metrics")) if record.get("image_metrics") is not None else None,
                record.get("before_image_path"),
                record.get("after_image_path"),
                record.get("diff_image_path"),
                record.get("notes", ""),
            ),
        )
        row = conn.execute("SELECT * FROM analyses WHERE id = ?", (cur.lastrowid,)).fetchone()
        return _row_to_dict(row)


def list_analyses(limit: int = 100) -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM analyses ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
        return [_row_to_dict(r) for r in rows]


def get_analysis(analysis_id: int) -> dict[str, Any] | None:
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,)).fetchone()
        return _row_to_dict(row) if row else None


def delete_analysis(analysis_id: int) -> bool:
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM analyses WHERE id = ?", (analysis_id,))
        return cur.rowcount > 0


def get_history_stats() -> dict[str, Any]:
    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) FROM analyses").fetchone()[0]
        class_rows = conn.execute(
            "SELECT predicted_class, COUNT(*) as cnt FROM analyses GROUP BY predicted_class"
        ).fetchall()
        mode_rows = conn.execute(
            "SELECT mode, COUNT(*) as cnt FROM analyses GROUP BY mode"
        ).fetchall()
        model_rows = conn.execute(
            "SELECT model_name, COUNT(*) as cnt FROM analyses GROUP BY model_name ORDER BY cnt DESC"
        ).fetchall()
        disaster_rows = conn.execute(
            "SELECT disaster_type, COUNT(*) as cnt FROM analyses GROUP BY disaster_type ORDER BY cnt DESC"
        ).fetchall()
        avg_conf_row = conn.execute(
            "SELECT AVG(confidence) FROM analyses WHERE confidence IS NOT NULL"
        ).fetchone()
        recent_rows = conn.execute(
            "SELECT * FROM analyses ORDER BY id DESC LIMIT 6"
        ).fetchall()

        return {
            "total_analyses": total,
            "by_class": {r["predicted_class"]: r["cnt"] for r in class_rows},
            "by_mode": {r["mode"]: r["cnt"] for r in mode_rows},
            "by_model": [{"model_name": r["model_name"], "count": r["cnt"]} for r in model_rows],
            "by_disaster_type": [{"disaster_type": r["disaster_type"], "count": r["cnt"]} for r in disaster_rows],
            "avg_confidence": round(float(avg_conf_row[0]), 4) if avg_conf_row and avg_conf_row[0] is not None else None,
            "recent_analyses": [_row_to_dict(r) for r in recent_rows],
        }
