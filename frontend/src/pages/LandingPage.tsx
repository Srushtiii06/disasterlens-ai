import React from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Clock,
  Cpu,
  FileDown,
  Layers,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { NavPage } from '../types';

interface LandingProps {
  onNavigate: (page: NavPage) => void;
  totalAnalyses: number;
  bestAccuracy: number;
}

export function LandingPage({ onNavigate, totalAnalyses, bestAccuracy }: LandingProps) {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero section */}
      <section className="panel grid-overlay relative overflow-hidden p-8 sm:p-10 lg:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-600/15 blur-3xl" />

        <div className="relative max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-300">
            <Sparkles className="h-3.5 w-3.5" />
            Geospatial Damage Intelligence Platform
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl leading-[1.1]">
            DisasterLens{' '}
            <span className="bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">
              AI
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
            Rapid post-disaster damage assessment combining real{' '}
            <strong className="text-white">OpenCV before/after image comparison</strong> with the
            project’s <strong className="text-white">six Scikit-learn classification models</strong>,
            persistent SQLite incident tracking, interactive analytics, and downloadable PDF
            reports.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="btn-primary !px-6 !py-3 !text-sm"
            >
              <ScanSearch className="h-4 w-4" />
              Start Damage Analysis
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="btn-secondary !px-5 !py-3 !text-sm"
            >
              <Activity className="h-4 w-4 text-sky-400" />
              Open Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="btn-secondary !px-5 !py-3 !text-sm"
            >
              <BarChart3 className="h-4 w-4 text-sky-400" />
              Model Benchmarks
            </button>
          </div>
        </div>

        {/* Highlight strip */}
        <div className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatPill
            label="ML Algorithms"
            value="6"
            sub="LR, k-NN, DT, SVM, NB, RF"
          />
          <StatPill
            label="Damage Classes"
            value="4"
            sub="No, Minor, Major, Destroyed"
          />
          <StatPill
            label="Top Synthetic Accuracy"
            value={`${(bestAccuracy * 100).toFixed(1)}%`}
            sub="Original notebook test split"
          />
          <StatPill
            label="Saved Incidents"
            value={String(totalAnalyses)}
            sub="Persisted in local SQLite"
          />
        </div>
      </section>

      {/* Capabilities grid */}
      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <FeatureCard
          icon={Layers}
          title="Before / After Image Diff"
          desc="Upload pre- and post-disaster images with validation, interactive split slider, side-by-side view, and OpenCV TURBO change heatmaps."
          action="Launch Analyzer"
          onClick={() => onNavigate('analyze')}
        />
        <FeatureCard
          icon={Cpu}
          title="6 Original Scikit-learn Models"
          desc="Predict on numerical damage features using Logistic Regression, k-NN, Decision Tree, SVM (RBF), Naive Bayes, and Random Forest."
          action="Compare Models"
          onClick={() => onNavigate('analytics')}
        />
        <FeatureCard
          icon={Clock}
          title="Persistent Incident History"
          desc="Every assessment is saved automatically to SQLite with full features, metrics, explanations, and image comparisons."
          action="Browse History"
          onClick={() => onNavigate('history')}
        />
        <FeatureCard
          icon={FileDown}
          title="Downloadable PDF Reports"
          desc="Export executive-ready A4 PDF reports including visual comparisons, quantitative metrics, model consensus, and methodology notices."
          action="View Records"
          onClick={() => onNavigate('history')}
        />
        <FeatureCard
          icon={BarChart3}
          title="Real Notebook Metrics"
          desc="Explore exact accuracy, macro F1, confusion matrices, feature correlations, and scatter separability from the original notebook."
          action="Inspect Charts"
          onClick={() => onNavigate('analytics')}
        />
        <FeatureCard
          icon={ShieldAlert}
          title="Radical Transparency"
          desc="Clearly separates OpenCV pixel-change heuristics from synthetic Gaussian tabular ML demonstrations — never fabricating accuracy."
          action="Read Methodology"
          onClick={() => onNavigate('about')}
        />
      </section>
    </div>
  );
}

function StatPill({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-slate-700/70 bg-navy-950/75 p-4 backdrop-blur">
      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-1 font-mono text-2xl font-bold text-white">{value}</div>
      <div className="mt-0.5 text-xs text-slate-400">{sub}</div>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  desc,
  action,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="panel-interactive group flex flex-col items-start justify-between p-5 text-left"
    >
      <div>
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-300 transition group-hover:bg-sky-500/20">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="text-base font-semibold text-white">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{desc}</p>
      </div>
      <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 group-hover:text-sky-300">
        {action}
        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}
