import type {
  AnalysisRecord,
  AnalyticsPayload,
  ModelsMetadata,
  PredictionResponse,
  UploadedImageInfo,
} from './types';

// In production (Vercel), set VITE_API_BASE_URL to your deployed FastAPI origin
// (e.g. https://disasterlens-api.onrender.com). Locally it stays empty so Vite's
// dev proxy handles /api and /uploads seamlessly.
export const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
const API_BASE = `${API_ORIGIN}/api`;

export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

function normalizeRecord(record: AnalysisRecord): AnalysisRecord {
  return {
    ...record,
    before_image_url: resolveAssetUrl(record.before_image_url),
    after_image_url: resolveAssetUrl(record.after_image_url),
    diff_image_url: resolveAssetUrl(record.diff_image_url),
  };
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) msg = String(data.detail);
    } catch {
      // keep default
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export async function fetchHealth(): Promise<{
  status: string;
  models_loaded: number;
  data_source: string;
}> {
  return handleResponse(await fetch(`${API_BASE}/health`));
}

export async function fetchAnalytics(): Promise<AnalyticsPayload> {
  const data = await handleResponse<AnalyticsPayload>(await fetch(`${API_BASE}/analytics`));
  return {
    ...data,
    history: {
      ...data.history,
      recent_analyses: data.history.recent_analyses.map(normalizeRecord),
    },
  };
}

export async function fetchModels(): Promise<ModelsMetadata> {
  return handleResponse(await fetch(`${API_BASE}/models`));
}

export async function fetchHistory(limit = 100): Promise<{ items: AnalysisRecord[]; count: number }> {
  const data = await handleResponse<{ items: AnalysisRecord[]; count: number }>(
    await fetch(`${API_BASE}/history?limit=${limit}`)
  );
  return {
    ...data,
    items: data.items.map(normalizeRecord),
  };
}

export async function deleteHistoryItem(id: number): Promise<void> {
  await handleResponse(await fetch(`${API_BASE}/history/${id}`, { method: 'DELETE' }));
}

export async function uploadImageFile(
  file: File,
  role: 'before' | 'after'
): Promise<UploadedImageInfo> {
  const form = new FormData();
  form.append('file', file);
  form.append('role', role);
  const info = await handleResponse<UploadedImageInfo>(
    await fetch(`${API_BASE}/upload`, { method: 'POST', body: form })
  );
  return {
    ...info,
    url: resolveAssetUrl(info.url) ?? info.url,
  };
}

export async function predictSynthetic(payload: {
  title: string;
  location: string;
  disaster_type: string;
  model_key: string;
  pre_brightness: number;
  post_brightness: number;
  texture_change: number;
  edge_density: number;
  area_ratio: number;
  notes: string;
}): Promise<PredictionResponse> {
  const data = await handleResponse<PredictionResponse>(
    await fetch(`${API_BASE}/predict/synthetic`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  );
  return {
    ...data,
    analysis: normalizeRecord(data.analysis),
  };
}

export async function predictFromUploadedImages(payload: {
  title: string;
  location: string;
  disaster_type: string;
  before_filename: string;
  after_filename: string;
  model_key: string;
  notes: string;
}): Promise<PredictionResponse> {
  const data = await handleResponse<PredictionResponse>(
    await fetch(`${API_BASE}/predict/images/uploaded`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  );
  return {
    ...data,
    analysis: normalizeRecord(data.analysis),
  };
}

export function getPdfReportUrl(id: number): string {
  return `${API_BASE}/history/${id}/report`;
}
