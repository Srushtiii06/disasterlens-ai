import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  Clock,
  Cpu,
  Database,
  Eye,
  ScanSearch,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DamageBadge, ModeBadge } from '../components/StatusBadge';
import {
  CLASS_META,
  CLASS_ORDER,
  type AnalysisRecord,
  type AnalyticsPayload,
  type NavPage,
} from '../types';

interface DashboardProps {
  analytics: AnalyticsPayload | null;
  loading: boolean;
  onNavigate: (page: NavPage) => void;
  onSelectRecord: (record: AnalysisRecord) => void;
  onRunQuickDemo: () => Promise<void>;
  runningDemo: boolean;
}

export function DashboardPage({
  analytics,
  loading,
  onNavigate,
  onSelectRecord,
  onRunQuickDemo,
  runningDemo,
}: DashboardProps) {
  if (loading || !analytics) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="panel h-28 bg-navy-900/50" />
        ))}
        <div className="panel h-72 sm:col-span-2" />
        <div className="panel h-72 sm:col-span-2" />
      </div>
    );
  }

  const { history, ml } = analytics;
  const topModel = ml.models[0];

  const categoryData = CLASS_ORDER.map((cls) => ({
    name: CLASS_META[cls].label,
    key: cls,
    value: history.by_class[cls] ?? 0,
    color: CLASS_META[cls].color,
  }));
  const nonZeroCategories = categoryData.filter((d) => d.value > 0);

  const modelAccuracyData = ml.models.map((m) => ({
    name: m.name.replace(' (Gaussian)', '').replace(' (k=5)', ''),
    accuracy: Number((m.accuracy * 100).toFixed(1)),
    f1: Number((m.f1_macro * 100).toFixed(1)),
  }));

  const severeCount = (history.by_class.major_damage ?? 0) + (history.by_class.destroyed ?? 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Operations Dashboard</h2>
          <p className="mt-1 text-sm text-slate-400">
            Live incident summary from SQLite paired with real benchmark accuracies from the 6
            trained models.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onRunQuickDemo}
            disabled={runningDemo}
            className="btn-secondary !py-2 !text-xs"
          >
            <Cpu className="h-3.5 w-3.5 text-violet-400" />
            {runningDemo ? 'Running…' : 'Run Sample Synthetic Demo'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analyze')}
            className="btn-primary !py-2 !text-xs"
          >
            <ScanSearch className="h-3.5 w-3.5" />
            New Assessment
          </button>
        </div>
      </div>

      {/* Transparency banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200/90">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong>Transparency:</strong> Model accuracy bars reflect the original notebook’s{' '}
          <span className="font-mono">200-sample synthetic Gaussian dataset</span> (seed=42, 40
          test rows). Incident counts reflect real assessments stored in SQLite.
        </span>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Analyzed Incidents"
          value={String(history.total_analyses)}
          sub={`${history.by_mode.image_cv ?? 0} image CV · ${history.by_mode.synthetic_ml ?? 0} synthetic ML`}
          icon={Database}
          accent="sky"
        />
        <KpiCard
          label="Major / Destroyed"
          value={String(severeCount)}
          sub={
            history.total_analyses > 0
              ? `${((severeCount / history.total_analyses) * 100).toFixed(0)}% of analyzed incidents`
              : 'No incidents recorded yet'
          }
          icon={AlertTriangle}
          accent="orange"
        />
        <KpiCard
          label="Top Model Accuracy"
          value={`${(topModel.accuracy * 100).toFixed(1)}%`}
          sub={`${topModel.name} (synthetic test)`}
          icon={Award}
          accent="emerald"
        />
        <KpiCard
          label="Avg ML Confidence"
          value={history.avg_confidence !== null ? `${(history.avg_confidence * 100).toFixed(1)}%` : '—'}
          sub="Synthetic tabular predictions"
          icon={Activity}
          accent="violet"
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Accuracy chart */}
        <div className="panel p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-white">Model Comparison — Test Accuracy</h3>
              <p className="text-xs text-slate-400">
                Stratified 80/20 split (160 train / 40 test) · Exact notebook reproduction
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              Details <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelAccuracyData} margin={{ top: 8, right: 16, left: 8, bottom: 22 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                  tickLine={false}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  domain={[80, 100]}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0a1428',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#f1f5f9',
                    fontSize: '12px',
                  }}
                  formatter={(value: number) => [`${value}%`, 'Accuracy']}
                />
                <Bar dataKey="accuracy" radius={[8, 8, 0, 0]} maxBarSize={46}>
                  {modelAccuracyData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={idx < 3 ? '#38bdf8' : idx < 5 ? '#3b82f6' : '#6366f1'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Damage category distribution */}
        <div className="panel p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">Damage Category Distribution</h3>
            <p className="text-xs text-slate-400">Breakdown across saved SQLite incidents</p>
          </div>
          {nonZeroCategories.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700/80 bg-navy-950/40 px-4 text-center">
              <Database className="mb-2 h-7 w-7 text-slate-600" />
              <p className="text-sm font-medium text-slate-300">No analyzed incidents yet</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Upload a before/after image pair or run a synthetic ML demo to populate this chart.
              </p>
              <button
                type="button"
                onClick={onRunQuickDemo}
                disabled={runningDemo}
                className="btn-secondary mt-3 !py-1.5 !px-3 !text-xs"
              >
                Run Sample Demo
              </button>
            </div>
          ) : (
            <div className="flex h-64 flex-col">
              <div className="flex-1 min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={nonZeroCategories}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {nonZeroCategories.map((entry) => (
                        <Cell key={entry.key} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0a1428',
                        border: '1px solid #334155',
                        borderRadius: '12px',
                        color: '#f1f5f9',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2">
                {categoryData.map((c) => (
                  <div
                    key={c.key}
                    className="flex items-center justify-between rounded-lg bg-navy-950/70 px-2.5 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                      {c.name}
                    </span>
                    <span className="font-mono font-semibold text-white">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent analyses */}
      <div className="panel p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-sky-400" />
            <h3 className="text-base font-semibold text-white">Recent Analyses</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
          >
            View all <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {history.recent_analyses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700/80 bg-navy-950/40 p-8 text-center">
            <p className="text-sm text-slate-400">
              Your database starts clean. Run an assessment on the{' '}
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="font-semibold text-sky-400 hover:underline"
              >
                Analyze Damage
              </button>{' '}
              page or click <strong>Run Sample Synthetic Demo</strong> above.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-3">ID</th>
                  <th className="py-2.5 px-3">Assessment</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 px-3">Prediction</th>
                  <th className="py-2.5 px-3">Confidence / Index</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {history.recent_analyses.map((rec) => (
                  <tr key={rec.id} className="hover:bg-navy-850/50 transition">
                    <td className="py-3 pr-3 font-mono text-xs text-slate-500">#{rec.id}</td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-white">{rec.title}</div>
                      <div className="text-xs text-slate-400">
                        {rec.location || 'Unspecified'} ·{' '}
                        {new Date(rec.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <ModeBadge mode={rec.mode} />
                    </td>
                    <td className="py-3 px-3">
                      <DamageBadge damageClass={rec.predicted_class} size="xs" />
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-300">
                      {rec.mode === 'image_cv'
                        ? `Index ${(rec.severity_score ?? 0).toFixed(1)}/100`
                        : rec.confidence !== null
                          ? `${(rec.confidence * 100).toFixed(1)}%`
                          : '—'}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectRecord(rec)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-navy-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/50 hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5 text-sky-400" />
                        Inspect
                      </button>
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

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: 'sky' | 'orange' | 'emerald' | 'violet';
}) {
  const palette = {
    sky: 'border-sky-500/25 bg-sky-500/10 text-sky-300',
    orange: 'border-orange-500/25 bg-orange-500/10 text-orange-300',
    emerald: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300',
    violet: 'border-violet-500/25 bg-violet-500/10 text-violet-300',
  }[accent];

  return (
    <div className="panel p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</div>
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${palette}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2 font-mono text-3xl font-bold tracking-tight text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-400">{sub}</div>
    </div>
  );
}
