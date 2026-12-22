import React from 'react';
import { CLASS_META, type DamageClass } from '../types';

export function DamageBadge({
  damageClass,
  size = 'sm',
}: {
  damageClass: DamageClass | string;
  size?: 'xs' | 'sm' | 'lg';
}) {
  const meta =
    CLASS_META[damageClass as DamageClass] ?? {
      label: String(damageClass),
      color: '#64748b',
      bg: 'bg-slate-500/15',
      border: 'border-slate-500/35',
      text: 'text-slate-300',
    };

  const sizing =
    size === 'xs'
      ? 'px-2 py-0.5 text-[11px]'
      : size === 'lg'
        ? 'px-3.5 py-1.5 text-sm font-semibold'
        : 'px-2.5 py-1 text-xs font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${meta.bg} ${meta.border} ${meta.text} ${sizing} whitespace-nowrap`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}

export function ModeBadge({ mode }: { mode: 'image_cv' | 'synthetic_ml' }) {
  if (mode === 'image_cv') {
    return (
      <span className="inline-flex items-center rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300">
        OpenCV Image Diff
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[11px] font-medium text-violet-300">
      Synthetic ML Demo
    </span>
  );
}
