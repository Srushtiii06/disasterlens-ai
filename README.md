# DisasterLens AI — AI-Powered Disaster Damage Assessment System

A full-stack disaster damage assessment platform built around the original **Disaster Damage Classification** notebook (`disaster_damage_classification(1).html`).

> **Important Transparency Notice**
> - The six Scikit-learn models (`Logistic Regression`, `k-NN`, `Decision Tree`, `SVM (RBF)`, `Gaussian Naive Bayes`, `Random Forest`) are trained on the original notebook's **200-sample synthetic Gaussian tabular dataset** (`seed=42`, 50 samples per class). They do **not** perform deep-learning satellite image classification.
> - Uploaded before/after image pairs are analyzed with **real OpenCV computer-vision change detection** (brightness shift, absolute pixel difference, SSIM-like structural similarity, Laplacian texture change, Canny edge density, and a `TURBO` change heatmap overlay) and clearly labeled as a heuristic visual change index.

---

## Features

- **Modern Geospatial SaaS Frontend** (React + TypeScript + Vite + Tailwind CSS + Recharts)
  - Sidebar navigation with live backend health status
  - Landing overview, Operations Dashboard, Damage Analyzer, Model Analytics, Incident History, and About page
- **Before / After Image Upload & Comparison**
  - Drag-and-drop or click upload with file type and 12 MB size validation
  - Interactive split comparison slider, side-by-side view, and OpenCV change heatmap overlay
- **6 Preserved Scikit-learn Models & 4 Damage Classes**
  - Classes: `No Damage`, `Minor Damage`, `Major Damage`, `Destroyed`
  - Exact reproduction of original notebook test accuracies (`97.5%` LR / SVM / NB, `95.0%` k-NN / RF, `90.0%` DT)
  - Presets matching original notebook Gaussian class centers
- **FastAPI Backend + SQLite Persistence**
  - Health check, model metadata, upload validation, image CV analysis, synthetic ML prediction, analytics, and CRUD history
- **Downloadable PDF Reports**
  - Generated server-side with Matplotlib `PdfPages` (includes summary, images/heatmap, features, 6-model reference table, and transparency notice)

---

## Project Structure

```text
disaster management/
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI app, REST endpoints, CORS, static uploads
│   │   ├── database.py         # SQLite schema and CRUD operations
│   │   ├── ml_service.py       # Loads/runs all 6 trained Scikit-learn models
│   │   ├── image_analysis.py   # OpenCV before/after image diff + heatmap overlay
│   │   └── report_service.py   # A4 PDF report generator (Matplotlib PdfPages)
│   ├── data/
│   │   ├── models/             # Saved joblib models + metadata.json
│   │   ├── uploads/            # Uploaded images & generated heatmaps
│   │   └── disasterlens.db     # SQLite database (auto-created)
│   ├── train_models.py         # Reproduces original notebook dataset & training
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/         # Sidebar, ImageCompareSlider, StatusBadge, Modal
│   │   ├── pages/              # Landing, Dashboard, Analyze, Analytics, History, About
│   │   ├── api.ts              # Typed backend API client
│   │   ├── types.ts            # Shared TypeScript interfaces & class metadata
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── disaster_damage_classification(1).html   # Original notebook (untouched)
├── PROJECT_STATUS.md
└── README.md
```

---

## Run Locally

### 1. Backend (FastAPI — port `8001`)

```powershell
cd backend
python -m pip install -r requirements.txt
python train_models.py   # optional; backend auto-trains if models are missing
python -m uvicorn app.main:app --reload --port 8001
```

API docs will be available at: `http://127.0.0.1:8001/docs`

### 2. Frontend (Vite + React — port `5173`)

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite proxies `/api` and `/uploads` directly to `http://127.0.0.1:8001`.

---

## Key API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Backend & model health check |
| `GET` | `/api/models` | All 6 models, exact accuracies, confusion matrices, EDA scatter points |
| `GET` | `/api/sample-presets` | Original notebook class centers |
| `POST` | `/api/upload` | Validate & store a single image (`role=before\|after`) |
| `POST` | `/api/predict/synthetic` | Predict across 6 models on tabular features & save to SQLite |
| `POST` | `/api/predict/images` | Upload + analyze before/after pair via OpenCV & save |
| `POST` | `/api/predict/images/uploaded` | Analyze previously uploaded before/after pair via OpenCV & save |
| `GET` | `/api/analytics` | Aggregated SQLite incident stats + model benchmarks |
| `GET` | `/api/history` | List saved assessments |
| `GET` | `/api/history/{id}` | Retrieve a single assessment |
| `DELETE` | `/api/history/{id}` | Delete an assessment and its uploaded files |
| `GET` | `/api/history/{id}/report` | Download A4 PDF assessment report |

---

## Deploy Online (Vercel + Render / Railway)

Because the Python backend uses `scikit-learn`, `pandas`, `numpy`, `opencv-python-headless`, `matplotlib`, and local SQLite/file uploads, **deploy the backend separately** and host the **Vite React frontend on Vercel**:

1. **Push this project to a GitHub repository** (`.gitignore` already excludes `node_modules`, `dist`, `.env`, local SQLite DB, and uploaded files).
2. **Deploy Backend on Render** (using the included `render.yaml` Blueprint):
   - Render Dashboard → **New +** → **Blueprint** → select your GitHub repo.
   - Render automatically builds `backend/` with `pip install -r requirements.txt && python train_models.py` and starts `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
   - Copy your live backend URL (e.g. `https://disasterlens-api.onrender.com`).
3. **Deploy Frontend on Vercel** (Root Directory: `frontend`):
   - Vercel Dashboard → **Add New…** → **Project** → import your GitHub repo.
   - Set **Root Directory** to `frontend`.
   - Framework Preset: **Vite** (`frontend/vercel.json` is auto-detected).
   - Add Environment Variable: `VITE_API_BASE_URL` = your Render backend URL (no trailing slash).
   - Click **Deploy** and copy your live Vercel URL (e.g. `https://disasterlens-ai.vercel.app`).
4. **Lock down CORS (Recommended):**
   - In Render → `disasterlens-api` → **Environment**, set `ALLOWED_ORIGINS` = your Vercel URL (e.g. `https://disasterlens-ai.vercel.app`).

> **Free-tier persistence note:** Render's free tier uses ephemeral disk storage, so SQLite history and uploaded images reset on service restarts/redeploys. For permanent persistence, attach a Render Persistent Disk and set `DATA_DIR=/var/data` (already supported by the backend).
