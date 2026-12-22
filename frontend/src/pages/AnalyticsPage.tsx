import React, { useState } from 'react';
import { AlertTriangle, Award, BarChart3, Grid3X3 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CLASS_META, CLASS_ORDER, type ModelsMetadata } from '../types';

export function AnalyticsPage({ metadata }: { metadata: ModelsMetadata | null }) {
  const [selectedModelKey, setSelectedModelKey] = useState('logistic_regression');

  if (!metadata) {
    return <div className="panel h-64 animate-pulse" />;
  }

  const activeModel =
    metadata.models.find((m) => m.key === selectedModelKey) ?? metadata.models[0];

  const barData = metadata.models.map((m) => ({
    name: m.name.replace(' (Gaussian)', '').replace(' (k=5)', ''),
    Accuracy: Number((m.accuracy * 100).toFixed(2)),
    'Macro F1': Number((m.f1_macro * 100).toFixed(2)),
  }));

  const rfModel = metadata.models.find((m) => m.feature_importance);
  const importanceData = rfModel?.feature_importance
    ? Object.entries(rfModel.feature_importance)
        .map(([k, v]) => ({
          feature: k.replace(/_/g, ' '),
          importance: Number((v * 100).toFixed(1)),
        }))
        .sort((a, b) => b.importance - a.importance)
    : [];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">
          Model Analytics & Benchmarks
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Evaluation metrics reproduced exactly from the original 6 Scikit-learn classifiers on the
          synthetic Gaussian dataset ({metadata.dataset.total_samples} samples, seed=
          {metadata.dataset.random_seed}).
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200/90">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <span>{metadata.disclaimer}</span>
      </div>

      {/* Accuracy + F1 comparison */}
      <div className="panel p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-sky-400" />
          <h3 className="text-base font-semibold text-white">
            Accuracy vs. Macro F1 — All 6 Classifiers
          </h3>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
              />
              <YAxis
                domain={[80, 100]}
                unit="%"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(56,189,248,0.08)' }}
                contentStyle={{
                  backgroundColor: '#0a1428',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  color: '#f1f5f9',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
              <Bar dataKey="Accuracy" fill="#38bdf8" radius={[6, 6, 0, 0]} maxBarSize={36} />
              <Bar dataKey="Macro F1" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Leaderboard table */}
      <div className="panel p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-4 w-4 text-sky-400" />
          <h3 className="text-base font-semibold text-white">Model Benchmark Leaderboard</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-3">Model</th>
                <th className="py-2.5 px-3">Scaling</th>
                <th className="py-2.5 px-3">Accuracy</th>
                <th className="py-2.5 px-3">Original Notebook</th>
                <th className="py-2.5 px-3">Macro Prec.</th>
                <th className="py-2.5 px-3">Macro Recall</th>
                <th className="py-2.5 pl-3">Macro F1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {metadata.models.map((m) => (
                <tr
                  key={m.key}
                  onClick={() => setSelectedModelKey(m.key)}
                  className={`cursor-pointer transition ${
                    activeModel.key === m.key ? 'bg-sky-500/10' : 'hover:bg-navy-850/50'
                  }`}
                >
                  <td className="py-3 pr-3 font-medium text-white">{m.name}</td>
                  <td className="py-3 px-3 text-xs text-slate-400">
                    {m.uses_scaling ? 'StandardScaler' : 'Raw features'}
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold text-sky-300">
                    {(m.accuracy * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-400">
                    {(m.notebook_accuracy * 100).toFixed(2)}%
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">
                    {(m.precision_macro * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-300">
                    {(m.recall_macro * 100).toFixed(1)}%
                  </td>
                  <td className="py-3 pl-3 font-mono text-slate-200">
                    {(m.f1_macro * 100).toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Click any row to inspect its confusion matrix and per-class report below.
        </p>
      </div>

      {/* Confusion matrix + Scatter */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Confusion matrix */}
        <div className="panel p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Grid3X3 className="h-4 w-4 text-sky-400" />
              <h3 className="text-base font-semibold text-white">
                Confusion Matrix — {activeModel.name}
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-400">n = 40 test</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-1.5 text-center text-xs">
              <thead>
                <tr>
                  <th className="p-1 text-[10px] text-slate-500">True \ Pred</th>
                  {CLASS_ORDER.map((c) => (
                    <th key={c} className="p-1 text-[11px] font-medium text-slate-300">
                      {CLASS_META[c].short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {CLASS_ORDER.map((trueCls, rIdx) => (
                  <tr key={trueCls}>
                    <td className="pr-2 text-right text-[11px] font-medium text-slate-300">
                      {CLASS_META[trueCls].short}
                    </td>
                    {CLASS_ORDER.map((predCls, cIdx) => {
                      const val = activeModel.confusion_matrix[rIdx][cIdx];
                      const isDiag = rIdx === cIdx;
                      const intensity = Math.min(1, val / 10);
                      return (
                        <td
                          key={predCls}
                          className="rounded-lg py-3 font-mono text-sm font-bold border border-slate-800/80"
                          style={{
                            backgroundColor: isDiag
                              ? `rgba(14, 165, 233, ${0.15 + intensity * 0.65})`
                              : val > 0
                                ? `rgba(239, 68, 68, ${0.18 + intensity * 0.5})`
                                : 'rgba(10, 20, 40, 0.7)',
                            color: val > 0 ? '#f8fafc' : '#475569',
                          }}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Per-class F1 breakdown */}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CLASS_ORDER.map((cls) => {
              const m = activeModel.per_class[cls];
              return (
                <div key={cls} className="rounded-xl border border-slate-800 bg-navy-950/75 p-2.5">
                  <div className="text-[10px] font-medium" style={{ color: CLASS_META[cls].color }}>
                    {CLASS_META[cls].label}
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-white">
                    F1 {(m.f1 * 100).toFixed(0)}%
                  </div>
                  <div className="text-[10px] text-slate-500">
                    P {(m.precision * 100).toFixed(0)}% · R {(m.recall * 100).toFixed(0)}%
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Scatter separability plot */}
        <div className="panel p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">
              Class Separability: brightness_diff vs. edge_density
            </h3>
            <p className="text-xs text-slate-400">
              All 200 synthetic samples from the original notebook EDA scatter plot
            </p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 12, left: -12, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  type="number"
                  dataKey="brightness_diff"
                  name="brightness_diff"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  type="number"
                  dataKey="edge_density"
                  name="edge_density"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: '#475569' }}
                  contentStyle={{
                    backgroundColor: '#0a1428',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#f1f5f9',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                {CLASS_ORDER.map((cls) => (
                  <Scatter
                    key={cls}
                    name={CLASS_META[cls].label}
                    data={metadata.scatter_points.filter((p) => p.damage_class === cls)}
                    fill={CLASS_META[cls].color}
                    fillOpacity={0.75}
                  />
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Random Forest feature importance */}
      {importanceData.length > 0 && (
        <div className="panel p-5 sm:p-6">
          <h3 className="text-base font-semibold text-white">
            Random Forest Feature Importance (Synthetic Dataset)
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Relative contribution of each tabular feature in the 100-tree ensemble
          </p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={importanceData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="feature"
                  width={120}
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a1428',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#f1f5f9',
                    fontSize: '12px',
                  }}
                  formatter={(v: number) => [`${v}%`, 'Importance']}
                />
                <Bar dataKey="importance" radius={[0, 6, 6, 0]} maxBarSize={26}>
                  {importanceData.map((item, i) => (
                    <Cell key={item.feature} fill={i === 0 ? '#38bdf8' : i === 1 ? '#0ea5e9' : '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
