import React from 'react';
import { AlertTriangle, Code2, Cpu, Database, Layers, ShieldCheck } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">About DisasterLens AI</h2>
        <p className="mt-1 text-sm text-slate-400">
          Architecture, preserved machine-learning methodology, and honest capability boundaries.
        </p>
      </div>

      {/* Transparency highlight */}
      <div className="panel border-amber-500/35 bg-amber-500/5 p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-amber-200">
              Data & Model Transparency Statement
            </h3>
            <p className="text-sm leading-relaxed text-amber-100/85">
              This project preserves and wraps the existing notebook{' '}
              <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs">
                disaster_damage_classification(1).html
              </code>
              . That notebook trains six Scikit-learn classifiers on a{' '}
              <strong>200-sample synthetic Gaussian tabular dataset</strong> (seed=42, 50 samples
              per class across 6 numeric features). It does <strong>not</strong> perform
              deep-learning satellite image classification.
            </p>
            <p className="text-sm leading-relaxed text-amber-100/85">
              When you upload real before/after images in DisasterLens AI, the backend performs{' '}
              <strong>genuine OpenCV computer-vision change detection</strong> (SSIM, pixel
              difference, Laplacian texture change, Canny edge density, and TURBO heatmap overlay)
              and labels the output explicitly as a heuristic visual change index.
            </p>
          </div>
        </div>
      </div>

      {/* Stack grid */}
      <div className="grid gap-4 md:grid-cols-2">
        <InfoCard
          icon={Layers}
          title="Frontend Stack"
          items={[
            'React 18 + TypeScript + Vite',
            'Tailwind CSS custom dark-navy geospatial theme',
            'Recharts interactive charts & scatter plots',
            'Lucide icons + interactive image split slider',
          ]}
        />
        <InfoCard
          icon={Code2}
          title="Backend Stack"
          items={[
            'Python 3.13 + FastAPI REST API',
            'SQLite persistence for analysis history',
            'OpenCV real image-pair comparison & heatmap generation',
            'Matplotlib PdfPages downloadable A4 PDF reports',
          ]}
        />
        <InfoCard
          icon={Cpu}
          title="Preserved 6 ML Classifiers"
          items={[
            'Logistic Regression (StandardScaler) — 97.5% acc.',
            'SVM with RBF kernel (StandardScaler) — 97.5% acc.',
            'Gaussian Naive Bayes — 97.5% acc.',
            'k-Nearest Neighbors (k=5, scaled) — 95.0% acc.',
            'Random Forest (100 trees) — 95.0% acc.',
            'Decision Tree (max_depth=5) — 90.0% acc.',
          ]}
        />
        <InfoCard
          icon={Database}
          title="Preserved 4 Classes & 6 Features"
          items={[
            'Classes: No Damage, Minor Damage, Major Damage, Destroyed',
            'pre_brightness & post_brightness (luminance baseline)',
            'brightness_diff = post_brightness − pre_brightness',
            'texture_change, edge_density, and area_ratio',
          ]}
        />
      </div>

      <div className="panel p-6">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">Recommended Future Enhancements</h3>
        </div>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-300">
          <li>
            Train or fine-tune a real satellite damage model (e.g., Siamese CNN / U-Net) on the
            xBD / xView2 building damage dataset for genuine remote-sensing classification.
          </li>
          <li>
            Add automated image registration (ORB/homography alignment) to compensate for slight
            drone or satellite camera shifts between pre- and post-event captures.
          </li>
          <li>
            Add optional geospatial coordinate tagging and GeoTIFF ingestion for field response
            teams.
          </li>
        </ul>
      </div>
    </div>
  );
}

function InfoCard({
  icon: Icon,
  title,
  items,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  items: string[];
}) {
  return (
    <div className="panel p-5">
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10 text-sky-300">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="text-base font-semibold text-white">{title}</h3>
      </div>
      <ul className="space-y-2 text-sm text-slate-300">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-400" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
