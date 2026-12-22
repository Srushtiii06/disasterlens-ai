"""DisasterLens AI — FastAPI backend server."""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from app.database import (
    create_analysis,
    delete_analysis,
    get_analysis,
    get_history_stats,
    init_db,
    list_analyses,
)
from app.image_analysis import (
    MAX_IMAGE_BYTES,
    UPLOADS_DIR,
    analyze_image_pair,
    validate_image_filename,
)
from app.ml_service import MLService
from app.report_service import generate_pdf_report

app = FastAPI(
    title="DisasterLens AI API",
    description="AI-Powered Disaster Damage Assessment System backend.",
    version="1.0.0",
)

_raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
_allowed_origins = (
    ["*"]
    if not _raw_origins or _raw_origins == "*"
    else [o.strip().rstrip("/") for o in _raw_origins.split(",") if o.strip()]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=_allowed_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
init_db()
ml_service = MLService()

app.mount("/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

SYNTHETIC_DISCLAIMER = (
    "Synthetic-data demonstration: Predictions are produced by the six Scikit-learn models "
    "trained on the original notebook's 200-sample synthetic Gaussian tabular dataset (seed=42). "
    "This mode does not classify real satellite imagery."
)

IMAGE_CV_DISCLAIMER = (
    "Real image-change analysis uses OpenCV computer-vision heuristics (SSIM, pixel difference, "
    "Laplacian texture change, Canny edge density) — not a deep-learning satellite classifier. "
    "Any 6-model Scikit-learn comparison shown alongside is trained on synthetic Gaussian tabular data."
)


class SyntheticPredictRequest(BaseModel):
    title: str = Field(default="Synthetic Feature Assessment", max_length=140)
    location: str = Field(default="", max_length=140)
    disaster_type: str = Field(default="General", max_length=60)
    model_key: str = Field(default="logistic_regression")
    pre_brightness: float = Field(..., ge=0, le=255)
    post_brightness: float = Field(..., ge=0, le=255)
    texture_change: float = Field(..., ge=0, le=2.0)
    edge_density: float = Field(..., ge=0, le=2.0)
    area_ratio: float = Field(..., ge=0, le=1.5)
    notes: str = Field(default="", max_length=600)


class ImageAnalyzeExistingRequest(BaseModel):
    title: str = Field(default="Before/After Image Assessment", max_length=140)
    location: str = Field(default="", max_length=140)
    disaster_type: str = Field(default="General", max_length=60)
    before_filename: str
    after_filename: str
    model_key: str = Field(default="logistic_regression")
    notes: str = Field(default="", max_length=600)


def _save_upload(upload: UploadFile, prefix: str) -> tuple[str, Path]:
    ext = validate_image_filename(upload.filename or "")
    content = upload.file.read()
    if len(content) == 0:
        raise ValueError("Uploaded file is empty.")
    if len(content) > MAX_IMAGE_BYTES:
        raise ValueError(f"File exceeds {MAX_IMAGE_BYTES // (1024 * 1024)} MB limit.")
    filename = f"{prefix}_{uuid.uuid4().hex[:12]}{ext}"
    dest = UPLOADS_DIR / filename
    dest.write_bytes(content)
    return filename, dest


def _attach_image_urls(record: dict[str, Any]) -> dict[str, Any]:
    out = dict(record)
    out["before_image_url"] = f"/uploads/{Path(out['before_image_path']).name}" if out.get("before_image_path") else None
    out["after_image_url"] = f"/uploads/{Path(out['after_image_path']).name}" if out.get("after_image_path") else None
    out["diff_image_url"] = f"/uploads/{Path(out['diff_image_path']).name}" if out.get("diff_image_path") else None
    return out


@app.get("/")
def root() -> dict[str, Any]:
    return {
        "service": "DisasterLens AI API",
        "status": "ok",
        "docs": "/docs",
        "health": "/api/health",
    }


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "DisasterLens AI API",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "models_loaded": len(ml_service.models),
        "data_source": "synthetic_gaussian",
    }


@app.get("/api/models")
def get_models_metadata() -> dict[str, Any]:
    return ml_service.metadata


@app.get("/api/sample-presets")
def get_sample_presets() -> dict[str, Any]:
    return {
        "source": "Original notebook class centers (synthetic Gaussian dataset, seed=42)",
        "presets": ml_service.metadata["dataset"]["class_centers"],
    }


@app.post("/api/upload")
def upload_image(
    file: UploadFile = File(...),
    role: str = Form(default="image"),
) -> dict[str, Any]:
    prefix = "before" if role == "before" else "after" if role == "after" else "img"
    try:
        filename, dest = _save_upload(file, prefix)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    import cv2
    img = cv2.imread(str(dest))
    if img is None:
        dest.unlink(missing_ok=True)
        raise HTTPException(status_code=400, detail="File is not a valid readable image.")

    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    return {
        "filename": filename,
        "url": f"/uploads/{filename}",
        "width": w,
        "height": h,
        "size_bytes": dest.stat().st_size,
        "mean_brightness_255": round(float(gray.mean()), 2),
        "mean_brightness_100": round(float(gray.mean()) / 255.0 * 100.0, 2),
    }


@app.post("/api/predict/synthetic")
def predict_synthetic(req: SyntheticPredictRequest) -> dict[str, Any]:
    result = ml_service.predict_all(
        {
            "pre_brightness": req.pre_brightness,
            "post_brightness": req.post_brightness,
            "texture_change": req.texture_change,
            "edge_density": req.edge_density,
            "area_ratio": req.area_ratio,
        },
        selected_key=req.model_key,
    )

    record = create_analysis({
        "created_at": datetime.now(timezone.utc).isoformat(),
        "title": req.title.strip() or "Synthetic Feature Assessment",
        "location": req.location.strip(),
        "disaster_type": req.disaster_type.strip() or "General",
        "mode": "synthetic_ml",
        "model_key": result["selected"]["key"],
        "model_name": result["selected"]["name"],
        "predicted_class": result["selected"]["predicted_class"],
        "confidence": result["selected"]["confidence"],
        "severity_score": result["severity_score"],
        "summary": result["summary"],
        "explanation": result["explanation"],
        "data_disclaimer": SYNTHETIC_DISCLAIMER,
        "features": result["features"],
        "probabilities": result["selected"]["probabilities"],
        "all_models": result["all_models"],
        "notes": req.notes.strip(),
    })

    return {
        "analysis": _attach_image_urls(record),
        "consensus": result["consensus"],
    }


@app.post("/api/predict/images")
def predict_from_images(
    before_image: UploadFile = File(...),
    after_image: UploadFile = File(...),
    title: str = Form(default="Before/After Image Assessment"),
    location: str = Form(default=""),
    disaster_type: str = Form(default="General"),
    model_key: str = Form(default="logistic_regression"),
    notes: str = Form(default=""),
) -> dict[str, Any]:
    try:
        before_fn, before_path = _save_upload(before_image, "before")
        after_fn, after_path = _save_upload(after_image, "after")
        cv_result = analyze_image_pair(before_path, after_path)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    ml_compare = ml_service.predict_all(cv_result["extracted_features"], selected_key=model_key)

    record = create_analysis({
        "created_at": datetime.now(timezone.utc).isoformat(),
        "title": title.strip() or "Before/After Image Assessment",
        "location": location.strip(),
        "disaster_type": disaster_type.strip() or "General",
        "mode": "image_cv",
        "model_key": "opencv_change_cv",
        "model_name": "OpenCV Change Analysis",
        "predicted_class": cv_result["cv_predicted_class"],
        "confidence": None,  # Heuristic CV index, not a calibrated classifier probability
        "severity_score": cv_result["change_index"],
        "summary": cv_result["summary"],
        "explanation": cv_result["explanation"],
        "data_disclaimer": IMAGE_CV_DISCLAIMER,
        "features": cv_result["extracted_features"],
        "probabilities": None,
        "all_models": ml_compare["all_models"],
        "image_metrics": cv_result["image_metrics"],
        "before_image_path": before_fn,
        "after_image_path": after_fn,
        "diff_image_path": cv_result["diff_filename"],
        "notes": notes.strip(),
    })

    return {
        "analysis": _attach_image_urls(record),
        "consensus": ml_compare["consensus"],
        "ml_reference": ml_compare["selected"],
    }


@app.post("/api/predict/images/uploaded")
def predict_from_uploaded_images(req: ImageAnalyzeExistingRequest) -> dict[str, Any]:
    before_fn = Path(req.before_filename).name
    after_fn = Path(req.after_filename).name
    before_path = UPLOADS_DIR / before_fn
    after_path = UPLOADS_DIR / after_fn
    if not before_path.exists() or not after_path.exists():
        raise HTTPException(status_code=404, detail="Uploaded image files were not found on server.")

    try:
        cv_result = analyze_image_pair(before_path, after_path)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    ml_compare = ml_service.predict_all(cv_result["extracted_features"], selected_key=req.model_key)

    record = create_analysis({
        "created_at": datetime.now(timezone.utc).isoformat(),
        "title": req.title.strip() or "Before/After Image Assessment",
        "location": req.location.strip(),
        "disaster_type": req.disaster_type.strip() or "General",
        "mode": "image_cv",
        "model_key": "opencv_change_cv",
        "model_name": "OpenCV Change Analysis",
        "predicted_class": cv_result["cv_predicted_class"],
        "confidence": None,
        "severity_score": cv_result["change_index"],
        "summary": cv_result["summary"],
        "explanation": cv_result["explanation"],
        "data_disclaimer": IMAGE_CV_DISCLAIMER,
        "features": cv_result["extracted_features"],
        "probabilities": None,
        "all_models": ml_compare["all_models"],
        "image_metrics": cv_result["image_metrics"],
        "before_image_path": before_fn,
        "after_image_path": after_fn,
        "diff_image_path": cv_result["diff_filename"],
        "notes": req.notes.strip(),
    })

    return {
        "analysis": _attach_image_urls(record),
        "consensus": ml_compare["consensus"],
        "ml_reference": ml_compare["selected"],
    }


@app.get("/api/history")
def get_history(limit: int = 100) -> dict[str, Any]:
    rows = list_analyses(limit=min(max(limit, 1), 500))
    return {"items": [_attach_image_urls(r) for r in rows], "count": len(rows)}


@app.get("/api/history/{analysis_id}")
def get_history_item(analysis_id: int) -> dict[str, Any]:
    row = get_analysis(analysis_id)
    if not row:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    return _attach_image_urls(row)


@app.delete("/api/history/{analysis_id}")
def delete_history_item(analysis_id: int) -> dict[str, Any]:
    row = get_analysis(analysis_id)
    if not row:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    delete_analysis(analysis_id)
    for key in ("before_image_path", "after_image_path", "diff_image_path"):
        if row.get(key):
            (UPLOADS_DIR / Path(row[key]).name).unlink(missing_ok=True)
    return {"deleted": True, "id": analysis_id}


@app.get("/api/history/{analysis_id}/report")
def download_pdf_report(analysis_id: int) -> Response:
    row = get_analysis(analysis_id)
    if not row:
        raise HTTPException(status_code=404, detail="Analysis record not found.")
    pdf_bytes = generate_pdf_report(row)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="disasterlens_report_{analysis_id}.pdf"'
        },
    )


@app.get("/api/analytics")
def get_analytics() -> dict[str, Any]:
    stats = get_history_stats()
    stats["recent_analyses"] = [_attach_image_urls(r) for r in stats["recent_analyses"]]
    return {
        "history": stats,
        "ml": ml_service.metadata,
    }
