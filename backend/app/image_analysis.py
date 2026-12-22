"""Real OpenCV before/after image comparison and visual change analysis.

This module computes transparent computer-vision change metrics (brightness shift,
pixel difference, texture change, edge density shift, structural correlation,
and a color-coded change heatmap overlay). It explicitly does NOT claim to be a
deep-learning satellite building-segmentation or damage-classification model.
"""
from __future__ import annotations

import os
import uuid
from pathlib import Path
from typing import Any

import cv2
import numpy as np

_env_data_dir = os.getenv("DATA_DIR", "").strip()
_DATA_ROOT = Path(_env_data_dir) if _env_data_dir else Path(__file__).resolve().parent.parent / "data"
UPLOADS_DIR = _DATA_ROOT / "uploads"
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
MAX_IMAGE_BYTES = 12 * 1024 * 1024  # 12 MB
MAX_DIM = 900


def validate_image_filename(filename: str) -> str:
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported image format '{ext}'. Allowed formats: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )
    return ext


def _resize_max(img: np.ndarray, max_dim: int = MAX_DIM) -> np.ndarray:
    h, w = img.shape[:2]
    scale = min(1.0, max_dim / max(h, w))
    if scale < 1.0:
        return cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    return img


def _compute_structural_similarity(gray_a: np.ndarray, gray_b: np.ndarray) -> float:
    """Global simplified SSIM over smoothed luminance maps (returns 0..1)."""
    a = gray_a.astype(np.float64)
    b = gray_b.astype(np.float64)
    c1 = (0.01 * 255) ** 2
    c2 = (0.03 * 255) ** 2

    mu_a = cv2.GaussianBlur(a, (11, 11), 1.5)
    mu_b = cv2.GaussianBlur(b, (11, 11), 1.5)
    mu_a_sq = mu_a * mu_a
    mu_b_sq = mu_b * mu_b
    mu_ab = mu_a * mu_b

    sigma_a_sq = cv2.GaussianBlur(a * a, (11, 11), 1.5) - mu_a_sq
    sigma_b_sq = cv2.GaussianBlur(b * b, (11, 11), 1.5) - mu_b_sq
    sigma_ab = cv2.GaussianBlur(a * b, (11, 11), 1.5) - mu_ab

    num = (2 * mu_ab + c1) * (2 * sigma_ab + c2)
    den = (mu_a_sq + mu_b_sq + c1) * (sigma_a_sq + sigma_b_sq + c2)
    ssim_map = num / np.maximum(den, 1e-8)
    return float(np.clip(ssim_map.mean(), 0.0, 1.0))


def analyze_image_pair(before_path: Path, after_path: Path) -> dict[str, Any]:
    """Compare two uploaded images using OpenCV and produce change heatmap + metrics."""
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    before_bgr = cv2.imread(str(before_path))
    after_bgr = cv2.imread(str(after_path))
    if before_bgr is None:
        raise ValueError("Could not decode the before-disaster image.")
    if after_bgr is None:
        raise ValueError("Could not decode the after-disaster image.")

    orig_before_shape = (before_bgr.shape[1], before_bgr.shape[0])
    orig_after_shape = (after_bgr.shape[1], after_bgr.shape[0])

    # Normalize dimensions to the smaller working frame (capped at MAX_DIM)
    before_work = _resize_max(before_bgr, MAX_DIM)
    h, w = before_work.shape[:2]
    after_work = cv2.resize(after_bgr, (w, h), interpolation=cv2.INTER_AREA)

    gray_pre = cv2.cvtColor(before_work, cv2.COLOR_BGR2GRAY)
    gray_post = cv2.cvtColor(after_work, cv2.COLOR_BGR2GRAY)

    # 1. Brightness metrics (both 0-255 raw and 0-100 normalized to match tabular scale)
    pre_mean_255 = float(gray_pre.mean())
    post_mean_255 = float(gray_post.mean())
    pre_b_100 = round(pre_mean_255 / 255.0 * 100.0, 2)
    post_b_100 = round(post_mean_255 / 255.0 * 100.0, 2)
    brightness_diff_100 = round(post_b_100 - pre_b_100, 2)

    # 2. Absolute pixel difference
    diff_gray = cv2.absdiff(gray_pre, gray_post)
    mean_abs_diff = float(diff_gray.mean())
    changed_mask = diff_gray > 28
    changed_area_pct = float(changed_mask.mean() * 100.0)
    severe_changed_pct = float((diff_gray > 60).mean() * 100.0)

    # 3. Texture change via Laplacian variance & local gradient magnitude change
    lap_pre = float(cv2.Laplacian(gray_pre, cv2.CV_64F).var())
    lap_post = float(cv2.Laplacian(gray_post, cv2.CV_64F).var())
    tex_ratio = abs(lap_post - lap_pre) / max(lap_pre, lap_post, 1.0)
    # Blend Laplacian shift with normalized mean abs diff for a bounded 0..1 texture_change metric
    texture_change = float(np.clip(0.5 * tex_ratio + 0.5 * (mean_abs_diff / 80.0), 0.0, 1.0))

    # 4. Edge density (Canny)
    edges_pre = cv2.Canny(gray_pre, 80, 160)
    edges_post = cv2.Canny(gray_post, 80, 160)
    edge_density_pre = float((edges_pre > 0).mean())
    edge_density_post = float((edges_post > 0).mean())
    edge_density_delta = edge_density_post - edge_density_pre

    # 5. Structural similarity (SSIM) & preserved area ratio
    ssim_score = _compute_structural_similarity(gray_pre, gray_post)
    unchanged_ratio = float(np.clip(1.0 - (changed_area_pct / 100.0), 0.0, 1.0))
    area_ratio = float(np.clip(0.55 * ssim_score + 0.45 * unchanged_ratio, 0.0, 1.0))

    # 6. Composite OpenCV Visual Change Severity Index (0-100) — clearly labeled heuristic
    ssim_loss = 1.0 - ssim_score
    change_index = float(np.clip(
        (0.40 * ssim_loss + 0.30 * (changed_area_pct / 100.0) + 0.20 * texture_change + 0.10 * min(abs(brightness_diff_100) / 30.0, 1.0)) * 100.0,
        0.0,
        100.0,
    ))

    if change_index < 18:
        cv_class = "no_damage"
    elif change_index < 40:
        cv_class = "minor_damage"
    elif change_index < 66:
        cv_class = "major_damage"
    else:
        cv_class = "destroyed"

    # 7. Generate visual change heatmap overlay on the after-disaster image
    diff_norm = cv2.normalize(diff_gray, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    diff_blur = cv2.GaussianBlur(diff_norm, (7, 7), 0)
    heatmap = cv2.applyColorMap(diff_blur, cv2.COLORMAP_TURBO)
    # Stronger blend where change is higher
    alpha = np.clip((diff_blur.astype(np.float32) - 20.0) / 200.0, 0.0, 0.72)[..., None]
    overlay = (after_work.astype(np.float32) * (1.0 - alpha) + heatmap.astype(np.float32) * alpha).astype(np.uint8)

    # Also draw subtle bounding contour highlights around major contiguous change regions
    _, thresh = cv2.threshold(diff_blur, 95, 255, cv2.THRESH_BINARY)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7))
    thresh = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    min_box_area = max(120, int(h * w * 0.004))
    significant_regions = 0
    for cnt in contours:
        if cv2.contourArea(cnt) >= min_box_area:
            x, y, bw, bh = cv2.boundingRect(cnt)
            cv2.rectangle(overlay, (x, y), (x + bw, y + bh), (0, 230, 255), 2)
            significant_regions += 1

    diff_filename = f"diff_{uuid.uuid4().hex[:12]}.png"
    diff_path = UPLOADS_DIR / diff_filename
    cv2.imwrite(str(diff_path), overlay)

    # Normalized tabular feature mapping for optional synthetic ML model inspection
    # (note: real image brightness may sit outside the synthetic 25-60 center range)
    extracted_features = {
        "pre_brightness": pre_b_100,
        "post_brightness": post_b_100,
        "brightness_diff": brightness_diff_100,
        "texture_change": round(texture_change, 4),
        "edge_density": round(float(np.clip(edge_density_post * 3.0, 0.0, 1.0)), 4),
        "area_ratio": round(area_ratio, 4),
    }

    # Build transparent, honest explanation
    class_labels = {
        "no_damage": "No Damage",
        "minor_damage": "Minor Damage",
        "major_damage": "Major Damage",
        "destroyed": "Destroyed",
    }
    explanation = (
        f"OpenCV measured a structural similarity (SSIM) of {ssim_score:.3f}, "
        f"{changed_area_pct:.1f}% changed pixels (intensity delta > 28/255), "
        f"{severe_changed_pct:.1f}% severely altered pixels (> 60/255), "
        f"a brightness shift of {brightness_diff_100:+.1f} pts (0–100 scale), "
        f"and {significant_regions} contiguous high-change region(s). "
        f"These heuristic computer-vision change metrics yield a visual change index of {change_index:.1f}/100 "
        f"({class_labels[cv_class]}). Note: lighting, camera angle, or seasonal differences also affect pixel metrics."
    )

    return {
        "cv_predicted_class": cv_class,
        "cv_predicted_label": class_labels[cv_class],
        "change_index": round(change_index, 1),
        "diff_filename": diff_filename,
        "extracted_features": extracted_features,
        "explanation": explanation,
        "summary": (
            f"OpenCV image-change analysis detected {changed_area_pct:.1f}% altered area "
            f"(SSIM {ssim_score:.3f}, change index {change_index:.1f}/100) → {class_labels[cv_class]}."
        ),
        "image_metrics": {
            "before_resolution": f"{orig_before_shape[0]}x{orig_before_shape[1]}",
            "after_resolution": f"{orig_after_shape[0]}x{orig_after_shape[1]}",
            "analysis_resolution": f"{w}x{h}",
            "pre_brightness_255": round(pre_mean_255, 2),
            "post_brightness_255": round(post_mean_255, 2),
            "brightness_shift_255": round(post_mean_255 - pre_mean_255, 2),
            "mean_abs_diff": round(mean_abs_diff, 2),
            "changed_area_pct": round(changed_area_pct, 2),
            "severe_changed_pct": round(severe_changed_pct, 2),
            "ssim_score": round(ssim_score, 4),
            "edge_density_pre": round(edge_density_pre, 4),
            "edge_density_post": round(edge_density_post, 4),
            "edge_density_delta": round(edge_density_delta, 4),
            "laplacian_var_pre": round(lap_pre, 1),
            "laplacian_var_post": round(lap_post, 1),
            "significant_regions": significant_regions,
            "change_index": round(change_index, 1),
        },
    }
