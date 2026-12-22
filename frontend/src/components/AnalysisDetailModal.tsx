import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import { getPdfReportUrl } from '../api';
import { CLASS_META, CLASS_ORDER, type AnalysisRecord } from '../types';
import { ImageCompareSlider } from './ImageCompareSlider';
import { DamageBadge, ModeBadge } from './StatusBadge';

export function AnalysisResultView({
  record,
  compact = false,
  onDelete,
}: {
  record: AnalysisRecord;
  compact?: boolean;
  onDelete?: (id: number) => void;
}) {
  const accent = CLASS_META[record.predicted_class]?.color ?? '#38bdf8';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header Summary Card */}
      <div className="panel overflow-hidden">
        <div className="h-1 w-full" style={{ backgroundColor: accent }} />
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-500">INCIDENT #{record.id}</span>
                <ModeBadge mode={record.mode} />
                <span className="rounded-md bg-navy-800 px-2 py-0.5 text-[11px] text-slate-300">
                  {record.disaster_type}
                </span>
              </div>
              <h3 className="text-xl font-bold text-white">{record.title}</h3>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                {record.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-sky-400" />
                    {record.location}
                  </span>
                )}
                <span>{new Date(record.created_at).toLocaleString()}</span>
                <span>Method: {record.model_name}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={getPdfReportUrl(record.id)}
                className="btn-secondary !py-2 !px-3 !text-xs"
                target="_blank"
                rel="noreferrer"
              >
                <Download className="h-3.5 w-3.5 text-sky-400" />
                PDF Report
              </a>
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(record.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 transition hover:bg-red-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>

          {/* Primary KPI Strip */}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Predicted Category
              </div>
              <div className="mt-2">
                <DamageBadge damageClass={record.predicted_class} size="lg" />
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {record.mode === 'image_cv' ? 'CV Change Index' : 'Model Confidence'}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-bold text-white">
                  {record.mode === 'image_cv'
                    ? `${(record.severity_score ?? 0).toFixed(1)}`
                    : record.confidence !== null
                      ? `${(record.confidence * 100).toFixed(1)}%`
                      : 'N/A'}
                </span>
                <span className="text-xs text-slate-400">
                  {record.mode === 'image_cv' ? '/ 100 (heuristic)' : 'class probability'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {record.mode === 'image_cv' ? 'Changed Area / SSIM' : 'Severity Index'}
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-sky-300">
                {record.mode === 'image_cv' && record.image_metrics
                  ? `${record.image_metrics.changed_area_pct.toFixed(1)}% · ${record.image_metrics.ssim_score.toFixed(3)}`
                  : `${(record.severity_score ?? 0).toFixed(0)} / 100`}
              </div>
            </div>
          </div>

          {/* Summary & Explanation */}
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-800/80 bg-navy-950/50 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Assessment Summary
              </div>
              <p className="text-sm leading-relaxed text-slate-200">{record.summary}</p>
            </div>
            <div className="rounded-xl border border-slate-800/80 bg-navy-950/50 p-4">
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <FileText className="h-3.5 w-3.5 text-sky-400" />
                Explanation
              </div>
              <p className="text-sm leading-relaxed text-slate-300">{record.explanation}</p>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200/90">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{record.data_disclaimer}</span>
          </div>
        </div>
      </div>

      {/* Image comparison (if images exist) */}
      {record.before_image_url && record.after_image_url && (
        <div className="panel p-5 sm:p-6">
          <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-300">
            Visual Comparison & OpenCV Change Detection
          </h4>
          <ImageCompareSlider
            beforeUrl={record.before_image_url}
            afterUrl={record.after_image_url}
            diffUrl={record.diff_image_url}
          />
          {record.image_metrics && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricTile label="Changed Pixels" value={`${record.image_metrics.changed_area_pct.toFixed(1)}%`} />
              <MetricTile label="SSIM Similarity" value={record.image_metrics.ssim_score.toFixed(4)} />
              <MetricTile
                label="Brightness Δ"
                value={`${record.image_metrics.brightness_shift_255 >= 0 ? '+' : ''}${record.image_metrics.brightness_shift_255.toFixed(1)}`}
              />
              <MetricTile
                label="High-Change Regions"
                value={String(record.image_metrics.significant_regions)}
              />
            </div>
          )}
        </div>
      )}

      {/* Probabilities & 6-Model comparison */}
      {!compact && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Extracted/Input features */}
          <div className="panel p-5">
            <h4 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-300">
              Quantitative Features
            </h4>
            <div className="grid grid-cols-2 gap-2.5">
              {Object.entries(record.features).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-xl border border-slate-800 bg-navy-950/70 px-3 py-2.5"
                >
                  <div className="text-[11px] text-slate-400">
                    {k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                    {Number(v).toFixed(3)}
                  </div>
                </div>
              ))}
            </div>

            {record.probabilities && (
              <div className="mt-5">
                <h5 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Class Probabilities ({record.model_name})
                </h5>
                <div className="space-y-2">
                  {CLASS_ORDER.map((cls) => {
                    const prob = record.probabilities?.[cls] ?? 0;
                    const meta = CLASS_META[cls];
                    return (
                      <div key={cls} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300">{meta.label}</span>
                          <span className="font-mono text-slate-200">
                            {(prob * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-navy-950">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${prob * 100}%`, backgroundColor: meta.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* All 6 models consensus */}
          {record.all_models && (
            <div className="panel p-5">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
                  6-Model Synthetic Reference
                </h4>
                <span className="rounded bg-violet-500/10 px-2 py-0.5 text-[10px] font-medium text-violet-300 border border-violet-500/25">
                  Synthetic Tabular
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-2 pr-2">Model</th>
                      <th className="py-2 px-2">Test Acc.</th>
                      <th className="py-2 px-2">Prediction</th>
                      <th className="py-2 pl-2 text-right">Prob.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {record.all_models.map((m) => (
                      <tr key={m.key} className="hover:bg-navy-850/60">
                        <td className="py-2.5 pr-2 font-medium text-slate-200">{m.name}</td>
                        <td className="py-2.5 px-2 font-mono text-slate-400">
                          {(m.accuracy * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-2">
                          <DamageBadge damageClass={m.predicted_class} size="xs" />
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono text-slate-300">
                          {m.confidence !== null ? `${(m.confidence * 100).toFixed(1)}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {record.mode === 'image_cv' && (
                <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                  Note: Real image brightness/edge ranges differ from the synthetic dataset centers,
                  so the table above is shown strictly for educational comparison against the
                  original 6 notebook classifiers.
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-navy-950/75 px-3 py-2.5">
      <div className="text-[11px] text-slate-400">{label}</div>
      <div className="mt-0.5 font-mono text-sm font-bold text-white">{value}</div>
    </div>
  );
}

export function AnalysisDetailModal({
  record,
  onClose,
  onDelete,
}: {
  record: AnalysisRecord;
  onClose: () => void;
  onDelete?: (id: number) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-700/80 bg-navy-950 p-5 sm:p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="sticky top-0 float-right z-10 rounded-lg border border-slate-700 bg-navy-900 p-2 text-slate-400 hover:text-white"
          aria-label="Close detail modal"
        >
          <X className="h-4 w-4" />
        </button>
        <AnalysisResultView record={record} onDelete={onDelete} />
      </div>
    </div>
  );
}
