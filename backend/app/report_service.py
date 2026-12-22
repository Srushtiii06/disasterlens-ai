"""Generate clean PDF assessment reports using Matplotlib PdfPages (zero extra deps)."""
from __future__ import annotations

import io
import os
from pathlib import Path
from typing import Any

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import FancyBboxPatch
from PIL import Image

_env_data_dir = os.getenv("DATA_DIR", "").strip()
_DATA_ROOT = Path(_env_data_dir) if _env_data_dir else Path(__file__).resolve().parent.parent / "data"
UPLOADS_DIR = _DATA_ROOT / "uploads"

CLASS_LABELS = {
    "no_damage": "No Damage",
    "minor_damage": "Minor Damage",
    "major_damage": "Major Damage",
    "destroyed": "Destroyed",
}

CLASS_COLORS = {
    "no_damage": "#10b981",
    "minor_damage": "#f59e0b",
    "major_damage": "#f97316",
    "destroyed": "#ef4444",
}


def generate_pdf_report(record: dict[str, Any]) -> bytes:
    buf = io.BytesIO()
    pred_class = record.get("predicted_class", "no_damage")
    pred_label = CLASS_LABELS.get(pred_class, pred_class)
    accent = CLASS_COLORS.get(pred_class, "#3b82f6")

    with PdfPages(buf) as pdf:
        fig = plt.figure(figsize=(8.27, 11.69), facecolor="#f8fafc")  # A4 portrait

        # Header banner
        ax_hdr = fig.add_axes([0, 0.89, 1, 0.11])
        ax_hdr.set_facecolor("#0b162c")
        ax_hdr.set_xticks([])
        ax_hdr.set_yticks([])
        for sp in ax_hdr.spines.values():
            sp.set_visible(False)
        ax_hdr.text(0.05, 0.62, "DISASTERLENS AI", color="#60a5fa", fontsize=11, fontweight="bold")
        ax_hdr.text(0.05, 0.25, "Disaster Damage Assessment Report", color="white", fontsize=18, fontweight="bold")
        ax_hdr.text(0.95, 0.62, f"Incident #{record.get('id', '—')}", color="#cbd5e1", fontsize=10, ha="right")
        ax_hdr.text(0.95, 0.25, str(record.get("created_at", ""))[:19].replace("T", " ") + " UTC", color="#94a3b8", fontsize=9, ha="right")

        # Main canvas for text & cards
        ax = fig.add_axes([0.05, 0.04, 0.9, 0.83])
        ax.set_xlim(0, 1)
        ax.set_ylim(0, 1)
        ax.axis("off")

        # Title & meta
        ax.text(0, 0.96, str(record.get("title", "Untitled Assessment")), fontsize=14, fontweight="bold", color="#0f172a")
        meta_line = (
            f"Location: {record.get('location') or 'Not specified'}   |   "
            f"Type: {record.get('disaster_type') or 'General'}   |   "
            f"Mode: {'Image Change Analysis (OpenCV)' if record.get('mode') == 'image_cv' else 'Synthetic Tabular ML Demo'}"
        )
        ax.text(0, 0.925, meta_line, fontsize=9, color="#475569")

        # Result summary box
        card = FancyBboxPatch((0, 0.79), 1, 0.11, boxstyle="round,pad=0.015", facecolor="white", edgecolor="#cbd5e1", linewidth=1)
        ax.add_patch(card)
        bar = FancyBboxPatch((0, 0.79), 0.015, 0.11, boxstyle="round,pad=0.0", facecolor=accent, edgecolor=accent)
        ax.add_patch(bar)

        ax.text(0.04, 0.87, "PREDICTED DAMAGE CATEGORY", fontsize=8, color="#64748b", fontweight="bold")
        ax.text(0.04, 0.822, pred_label.upper(), fontsize=16, color=accent, fontweight="bold")

        conf = record.get("confidence")
        sev = record.get("severity_score")
        ax.text(0.45, 0.87, "CONFIDENCE / INDEX", fontsize=8, color="#64748b", fontweight="bold")
        conf_text = f"{conf * 100:.1f}% prob." if conf is not None else "Heuristic CV"
        sev_text = f"Severity: {sev:.1f}/100" if sev is not None else ""
        ax.text(0.45, 0.822, f"{conf_text}  {sev_text}".strip(), fontsize=11, color="#0f172a", fontweight="bold")

        ax.text(0.75, 0.87, "METHOD / MODEL", fontsize=8, color="#64748b", fontweight="bold")
        ax.text(0.75, 0.822, str(record.get("model_name", "")), fontsize=10, color="#0f172a", fontweight="bold")

        # Summary & explanation
        import textwrap
        ax.text(0, 0.75, "Assessment Summary", fontsize=10.5, fontweight="bold", color="#0f172a")
        summary_wrapped = textwrap.fill(str(record.get("summary", "")), width=95)
        ax.text(0, 0.725, summary_wrapped, fontsize=8.8, color="#334155", va="top")

        ax.text(0, 0.65, "Technical Explanation", fontsize=10.5, fontweight="bold", color="#0f172a")
        exp_wrapped = textwrap.fill(str(record.get("explanation", "")), width=95)
        ax.text(0, 0.625, exp_wrapped, fontsize=8.5, color="#334155", va="top")

        # Image section if present
        y_after_images = 0.50
        before_fn = record.get("before_image_path")
        after_fn = record.get("after_image_path")
        diff_fn = record.get("diff_image_path")
        if before_fn and after_fn:
            imgs = [
                ("Before Disaster", UPLOADS_DIR / Path(before_fn).name),
                ("After Disaster", UPLOADS_DIR / Path(after_fn).name),
            ]
            if diff_fn:
                imgs.append(("OpenCV Change Heatmap", UPLOADS_DIR / Path(diff_fn).name))
            width_each = 0.28 if len(imgs) == 3 else 0.42
            gap = 0.03
            start_x = 0.05
            for idx, (lbl, pth) in enumerate(imgs):
                if pth.exists():
                    iax = fig.add_axes([start_x + idx * (width_each + gap), 0.30, width_each, 0.17])
                    iax.imshow(Image.open(pth).convert("RGB"))
                    iax.set_title(lbl, fontsize=8.5, fontweight="bold", color="#0f172a", pad=4)
                    iax.set_xticks([])
                    iax.set_yticks([])
                    for sp in iax.spines.values():
                        sp.set_edgecolor("#cbd5e1")
            y_after_images = 0.31

        # Extracted features table
        features = record.get("features") or {}
        if features:
            ax.text(0, y_after_images - 0.02, "Quantitative Features", fontsize=10.5, fontweight="bold", color="#0f172a")
            y_row = y_after_images - 0.055
            items = list(features.items())
            for i, (k, v) in enumerate(items):
                col_x = 0.0 if i % 2 == 0 else 0.52
                if i > 0 and i % 2 == 0:
                    y_row -= 0.032
                ax.text(col_x, y_row, k.replace("_", " ").title(), fontsize=8.5, color="#475569")
                val_str = f"{v:.4f}" if isinstance(v, (int, float)) else str(v)
                ax.text(col_x + 0.32, y_row, val_str, fontsize=8.5, fontweight="bold", color="#0f172a")
            y_next = y_row - 0.045
        else:
            y_next = y_after_images - 0.04

        # Model comparison summary if present
        all_models = record.get("all_models") or []
        if all_models and y_next > 0.16:
            ax.text(0, y_next, "6-Model Synthetic Benchmark Comparison", fontsize=10.5, fontweight="bold", color="#0f172a")
            y_row = y_next - 0.03
            ax.text(0.0, y_row, "Model", fontsize=8, fontweight="bold", color="#64748b")
            ax.text(0.38, y_row, "Test Acc.", fontsize=8, fontweight="bold", color="#64748b")
            ax.text(0.55, y_row, "Predicted Class", fontsize=8, fontweight="bold", color="#64748b")
            ax.text(0.82, y_row, "Model Prob.", fontsize=8, fontweight="bold", color="#64748b")
            y_row -= 0.025
            for m in all_models[:6]:
                ax.text(0.0, y_row, str(m.get("name", "")), fontsize=8.2, color="#0f172a")
                ax.text(0.38, y_row, f"{m.get('accuracy', 0) * 100:.1f}%", fontsize=8.2, color="#334155")
                ax.text(0.55, y_row, str(m.get("predicted_label", "")), fontsize=8.2, color="#0f172a", fontweight="bold")
                mc = m.get("confidence")
                ax.text(0.82, y_row, f"{mc * 100:.1f}%" if mc is not None else "N/A", fontsize=8.2, color="#334155")
                y_row -= 0.023

        # Transparency disclaimer box at bottom
        disc = FancyBboxPatch((0, 0.0), 1, 0.075, boxstyle="round,pad=0.01", facecolor="#fff7ed", edgecolor="#fdba74", linewidth=0.9)
        ax.add_patch(disc)
        ax.text(0.02, 0.055, "METHODOLOGY & DATA TRANSPARENCY NOTICE", fontsize=7.5, fontweight="bold", color="#9a3412")
        disc_wrapped = textwrap.fill(str(record.get("data_disclaimer", "")), width=108)
        ax.text(0.02, 0.04, disc_wrapped, fontsize=7.1, color="#7c2d12", va="top")

        pdf.savefig(fig, facecolor="#f8fafc")
        plt.close(fig)

    buf.seek(0)
    return buf.read()
