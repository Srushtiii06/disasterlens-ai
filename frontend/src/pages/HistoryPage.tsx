import React, { useMemo, useState } from 'react';
import { Download, Eye, Search, Trash2, Clock } from 'lucide-react';
import { getPdfReportUrl } from '../api';
import { DamageBadge, ModeBadge } from '../components/StatusBadge';
import { CLASS_META, CLASS_ORDER, type AnalysisRecord, type NavPage } from '../types';

interface HistoryPageProps {
  records: AnalysisRecord[];
  onSelect: (record: AnalysisRecord) => void;
  onDelete: (id: number) => Promise<void>;
  onNavigate: (page: NavPage) => void;
}

export function HistoryPage({ records, onSelect, onDelete, onNavigate }: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.disaster_type.toLowerCase().includes(q) ||
        String(r.id).includes(q);
      const matchesClass = classFilter === 'all' || r.predicted_class === classFilter;
      const matchesMode = modeFilter === 'all' || r.mode === modeFilter;
      return matchesQ && matchesClass && matchesMode;
    });
  }, [records, query, classFilter, modeFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Incident History</h2>
          <p className="mt-1 text-sm text-slate-400">
            Browse, inspect, filter, delete, or export PDF reports for every assessment stored in
            SQLite.
          </p>
        </div>
        <span className="rounded-xl border border-slate-700/80 bg-navy-900 px-3.5 py-2 font-mono text-xs text-slate-300">
          {filtered.length} / {records.length} records
        </span>
      </div>

      {/* Filters */}
      <div className="panel p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, location, type, or ID…"
            className="input-field !pl-9"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className="input-field !w-auto min-w-[160px]"
        >
          <option value="all">All damage classes</option>
          {CLASS_ORDER.map((c) => (
            <option key={c} value={c}>
              {CLASS_META[c].label}
            </option>
          ))}
        </select>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="input-field !w-auto min-w-[170px]"
        >
          <option value="all">All modes</option>
          <option value="image_cv">OpenCV Image Diff</option>
          <option value="synthetic_ml">Synthetic ML Demo</option>
        </select>
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Clock className="mb-3 h-8 w-8 text-slate-600" />
            <p className="text-sm font-medium text-slate-300">
              {records.length === 0 ? 'No assessments saved yet' : 'No records match your filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {records.length === 0
                ? 'Run an image comparison or synthetic ML demo to create your first record.'
                : 'Try adjusting your search or filter selections.'}
            </p>
            {records.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="btn-primary mt-4 !py-2 !text-xs"
              >
                Start First Analysis
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-navy-950/60 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-5 pr-3">ID</th>
                  <th className="py-3 px-3">Assessment</th>
                  <th className="py-3 px-3">Mode</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Score / Conf.</th>
                  <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-navy-850/50 transition">
                    <td className="py-3.5 pl-5 pr-3 font-mono text-xs text-slate-500">#{r.id}</td>
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        {r.diff_image_url && (
                          <img
                            src={r.diff_image_url}
                            alt=""
                            className="h-10 w-14 rounded-lg border border-slate-700 object-cover hidden sm:block"
                          />
                        )}
                        <div>
                          <div className="font-medium text-white">{r.title}</div>
                          <div className="text-xs text-slate-400">
                            {r.disaster_type} · {r.location || 'Unspecified'} ·{' '}
                            {new Date(r.created_at).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <ModeBadge mode={r.mode} />
                    </td>
                    <td className="py-3.5 px-3">
                      <DamageBadge damageClass={r.predicted_class} size="xs" />
                    </td>
                    <td className="py-3.5 px-3 font-mono text-xs text-slate-300">
                      {r.mode === 'image_cv'
                        ? `Idx ${(r.severity_score ?? 0).toFixed(1)}`
                        : r.confidence !== null
                          ? `${(r.confidence * 100).toFixed(1)}%`
                          : '—'}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelect(r)}
                          className="rounded-lg border border-slate-700 bg-navy-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/50 hover:text-white inline-flex items-center gap-1"
                        >
                          <Eye className="h-3.5 w-3.5 text-sky-400" />
                          View
                        </button>
                        <a
                          href={getPdfReportUrl(r.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-slate-700 bg-navy-900 p-1.5 text-slate-300 hover:border-sky-500/50 hover:text-sky-300"
                          title="Download PDF Report"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onDelete(r.id)}
                          className="rounded-lg border border-slate-700 bg-navy-900 p-1.5 text-slate-400 hover:border-red-500/50 hover:text-red-300"
                          title="Delete record"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
