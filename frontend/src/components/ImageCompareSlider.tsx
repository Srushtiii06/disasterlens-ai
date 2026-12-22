import React, { useState } from 'react';
import { Columns2, Eye, Layers, MoveHorizontal } from 'lucide-react';

interface ImageCompareProps {
  beforeUrl: string;
  afterUrl: string;
  diffUrl?: string | null;
  beforeLabel?: string;
  afterLabel?: string;
}

export function ImageCompareSlider({
  beforeUrl,
  afterUrl,
  diffUrl,
  beforeLabel = 'Before Disaster',
  afterLabel = 'After Disaster',
}: ImageCompareProps) {
  const [sliderPos, setSliderPos] = useState(50);
  const [viewMode, setViewMode] = useState<'slider' | 'side' | 'heatmap'>('slider');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-700/80 bg-navy-950/90 p-1">
          <button
            type="button"
            onClick={() => setViewMode('slider')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'slider'
                ? 'bg-sky-500/20 text-sky-300 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MoveHorizontal className="h-3.5 w-3.5" />
            Compare Slider
          </button>
          <button
            type="button"
            onClick={() => setViewMode('side')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              viewMode === 'side'
                ? 'bg-sky-500/20 text-sky-300 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            Side-by-Side
          </button>
          {diffUrl && (
            <button
              type="button"
              onClick={() => setViewMode('heatmap')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'heatmap'
                  ? 'bg-sky-500/20 text-sky-300 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Change Heatmap
            </button>
          )}
        </div>
        {viewMode === 'slider' && (
          <span className="font-mono text-xs text-slate-400">
            Split: {sliderPos}%
          </span>
        )}
      </div>

      {viewMode === 'slider' && (
        <div className="relative overflow-hidden rounded-2xl border border-slate-700/70 bg-navy-950 select-none aspect-[16/10]">
          {/* After image (base layer) */}
          <img
            src={afterUrl}
            alt={afterLabel}
            className="absolute inset-0 h-full w-full object-cover"
            draggable={false}
          />
          {/* Before image (clipped overlay) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
          >
            <img
              src={beforeUrl}
              alt={beforeLabel}
              className="absolute inset-0 h-full w-full object-cover"
              draggable={false}
            />
          </div>

          {/* Labels */}
          <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-navy-950/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-300 backdrop-blur border border-sky-500/30">
            {beforeLabel}
          </span>
          <span className="pointer-events-none absolute right-3 top-3 rounded-lg bg-navy-950/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-orange-300 backdrop-blur border border-orange-500/30">
            {afterLabel}
          </span>

          {/* Divider line */}
          <div
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.85)]"
            style={{ left: `${sliderPos}%` }}
          >
            <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-sky-300 bg-navy-900/95 text-sky-300 shadow-lg">
              <MoveHorizontal className="h-4 w-4" />
            </div>
          </div>

          {/* Interactive range slider */}
          <input
            type="range"
            min={0}
            max={100}
            value={sliderPos}
            onChange={(e) => setSliderPos(Number(e.target.value))}
            aria-label="Comparison split slider"
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          />
        </div>
      )}

      {viewMode === 'side' && (
        <div className={`grid gap-3 ${diffUrl ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          <div className="overflow-hidden rounded-xl border border-slate-700/70 bg-navy-950">
            <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 text-xs font-medium text-sky-300">
              <span>{beforeLabel}</span>
              <Eye className="h-3.5 w-3.5 opacity-60" />
            </div>
            <img src={beforeUrl} alt={beforeLabel} className="aspect-[4/3] w-full object-cover" />
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-700/70 bg-navy-950">
            <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 text-xs font-medium text-orange-300">
              <span>{afterLabel}</span>
              <Eye className="h-3.5 w-3.5 opacity-60" />
            </div>
            <img src={afterUrl} alt={afterLabel} className="aspect-[4/3] w-full object-cover" />
          </div>
          {diffUrl && (
            <div className="overflow-hidden rounded-xl border border-slate-700/70 bg-navy-950">
              <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 text-xs font-medium text-cyan-300">
                <span>OpenCV Change Heatmap</span>
                <Layers className="h-3.5 w-3.5 opacity-60" />
              </div>
              <img src={diffUrl} alt="Change heatmap" className="aspect-[4/3] w-full object-cover" />
            </div>
          )}
        </div>
      )}

      {viewMode === 'heatmap' && diffUrl && (
        <div className="overflow-hidden rounded-2xl border border-slate-700/70 bg-navy-950">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              OpenCV Change Intensity Overlay (TURBO Colormap)
            </span>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <span>Low</span>
              <span className="h-2 w-20 rounded-full bg-gradient-to-r from-blue-600 via-emerald-400 via-yellow-400 to-red-600" />
              <span>High</span>
            </div>
          </div>
          <img
            src={diffUrl}
            alt="OpenCV change heatmap overlay"
            className="max-h-[460px] w-full object-contain bg-black/40"
          />
          <p className="border-t border-slate-800 px-4 py-2 text-[11px] text-slate-400">
            Cyan bounding boxes highlight contiguous regions exceeding the high-change threshold.
          </p>
        </div>
      )}
    </div>
  );
}
