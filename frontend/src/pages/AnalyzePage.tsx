import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  ImagePlus,
  Loader2,
  ScanSearch,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  predictFromUploadedImages,
  predictSynthetic,
  uploadImageFile,
} from '../api';
import { AnalysisResultView } from '../components/AnalysisDetailModal';
import { ImageCompareSlider } from '../components/ImageCompareSlider';
import {
  CLASS_META,
  CLASS_ORDER,
  type AnalysisRecord,
  type DamageClass,
  type ModelsMetadata,
  type UploadedImageInfo,
} from '../types';

interface AnalyzePageProps {
  modelsMetadata: ModelsMetadata | null;
  onAnalysisCreated: (record: AnalysisRecord) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/bmp'];
const MAX_BYTES = 12 * 1024 * 1024;
const DISASTER_TYPES = ['Flood', 'Earthquake', 'Wildfire', 'Cyclone / Storm', 'Landslide', 'General'];

export function AnalyzePage({ modelsMetadata, onAnalysisCreated }: AnalyzePageProps) {
  const [mode, setMode] = useState<'image_cv' | 'synthetic_ml'>('image_cv');

  // Shared metadata
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [disasterType, setDisasterType] = useState('Earthquake');
  const [modelKey, setModelKey] = useState('logistic_regression');
  const [notes, setNotes] = useState('');

  // Image upload state
  const [beforeImg, setBeforeImg] = useState<UploadedImageInfo | null>(null);
  const [afterImg, setAfterImg] = useState<UploadedImageInfo | null>(null);
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter, setUploadingAfter] = useState(false);

  // Synthetic ML feature inputs (defaults to minor_damage center)
  const [preBrightness, setPreBrightness] = useState(58);
  const [postBrightness, setPostBrightness] = useState(52);
  const [textureChange, setTextureChange] = useState(0.3);
  const [edgeDensity, setEdgeDensity] = useState(0.35);
  const [areaRatio, setAreaRatio] = useState(0.92);

  // Execution state
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisRecord | null>(null);

  const beforeRef = useRef<HTMLInputElement>(null);
  const afterRef = useRef<HTMLInputElement>(null);

  const handleFilePick = async (file: File | undefined, role: 'before' | 'after') => {
    if (!file) return;
    setError(null);

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(`Unsupported file type "${file.type}". Please upload JPG, PNG, WEBP, or BMP.`);
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Image exceeds the 12 MB upload limit.');
      return;
    }

    if (role === 'before') setUploadingBefore(true);
    else setUploadingAfter(true);

    try {
      const info = await uploadImageFile(file, role);
      if (role === 'before') setBeforeImg(info);
      else setAfterImg(info);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      if (role === 'before') setUploadingBefore(false);
      else setUploadingAfter(false);
    }
  };

  const applyPreset = (cls: DamageClass) => {
    const center = modelsMetadata?.dataset.class_centers[cls];
    if (!center) return;
    setPreBrightness(center.pre_brightness);
    setPostBrightness(center.post_brightness);
    setTextureChange(center.texture_change);
    setEdgeDensity(center.edge_density);
    setAreaRatio(center.area_ratio);
    if (!title) setTitle(`Synthetic ${CLASS_META[cls].label} Sample`);
  };

  const runAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAnalyzing(true);

    try {
      if (mode === 'image_cv') {
        if (!beforeImg || !afterImg) {
          throw new Error('Please upload both a before-disaster and an after-disaster image.');
        }
        const res = await predictFromUploadedImages({
          title: title.trim() || 'Before/After Image Assessment',
          location: location.trim(),
          disaster_type: disasterType,
          before_filename: beforeImg.filename,
          after_filename: afterImg.filename,
          model_key: modelKey,
          notes: notes.trim(),
        });
        setResult(res.analysis);
        onAnalysisCreated(res.analysis);
      } else {
        const res = await predictSynthetic({
          title: title.trim() || 'Synthetic Feature Assessment',
          location: location.trim(),
          disaster_type: disasterType,
          model_key: modelKey,
          pre_brightness: preBrightness,
          post_brightness: postBrightness,
          texture_change: textureChange,
          edge_density: edgeDensity,
          area_ratio: areaRatio,
          notes: notes.trim(),
        });
        setResult(res.analysis);
        onAnalysisCreated(res.analysis);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const brightnessDiff = postBrightness - preBrightness;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Disaster Damage Analysis</h2>
          <p className="mt-1 text-sm text-slate-400">
            Compare real before/after images with OpenCV or run the original 6 Scikit-learn models
            on synthetic numerical features.
          </p>
        </div>

        {/* Mode switcher */}
        <div className="inline-flex rounded-xl border border-slate-700/80 bg-navy-950 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('image_cv');
              setError(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              mode === 'image_cv'
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            Before/After Image Diff (OpenCV)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('synthetic_ml');
              setError(null);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              mode === 'synthetic_ml'
                ? 'bg-violet-500/20 text-violet-300 border border-violet-500/35'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            Synthetic Tabular ML (6 Models)
          </button>
        </div>
      </div>

      {/* Mode transparency notice */}
      <div
        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs ${
          mode === 'image_cv'
            ? 'border-sky-500/25 bg-sky-500/5 text-sky-200/90'
            : 'border-violet-500/25 bg-violet-500/5 text-violet-200/90'
        }`}
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        {mode === 'image_cv' ? (
          <span>
            <strong>Real Image Comparison Mode:</strong> Computes actual OpenCV metrics (SSIM,
            pixel difference, Canny edges, Laplacian texture, TURBO heatmap). This is a
            computer-vision change heuristic — not a deep-learning satellite classifier.
          </span>
        ) : (
          <span>
            <strong>Synthetic-Data ML Mode:</strong> Runs the 6 original Scikit-learn models trained
            on the notebook’s 200-sample synthetic Gaussian dataset (seed=42). Does not classify
            real satellite imagery.
          </span>
        )}
      </div>

      <form onSubmit={runAnalysis} className="grid gap-6 lg:grid-cols-12">
        {/* Left main panel */}
        <div className="space-y-5 lg:col-span-8">
          {mode === 'image_cv' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <UploadCard
                  label="Before-Disaster Image"
                  accent="sky"
                  info={beforeImg}
                  loading={uploadingBefore}
                  inputRef={beforeRef}
                  onPick={(f) => handleFilePick(f, 'before')}
                  onClear={() => setBeforeImg(null)}
                />
                <UploadCard
                  label="After-Disaster Image"
                  accent="orange"
                  info={afterImg}
                  loading={uploadingAfter}
                  inputRef={afterRef}
                  onPick={(f) => handleFilePick(f, 'after')}
                  onClear={() => setAfterImg(null)}
                />
              </div>

              {beforeImg && afterImg && (
                <div className="panel p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Live Preview Comparison</h3>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Ready to analyze
                    </span>
                  </div>
                  <ImageCompareSlider beforeUrl={beforeImg.url} afterUrl={afterImg.url} />
                </div>
              )}
            </>
          ) : (
            <div className="panel p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-white">Numerical Damage Features</h3>
                  <p className="text-xs text-slate-400">
                    Adjust sliders or load an original notebook class-center preset.
                  </p>
                </div>
                <Sparkles className="h-4 w-4 text-violet-400" />
              </div>

              {/* Presets */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CLASS_ORDER.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => applyPreset(cls)}
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold transition hover:brightness-110 ${CLASS_META[cls].bg} ${CLASS_META[cls].border} ${CLASS_META[cls].text}`}
                  >
                    Preset: {CLASS_META[cls].short}
                  </button>
                ))}
              </div>

              {/* Sliders */}
              <div className="grid gap-4 sm:grid-cols-2">
                <SliderField
                  label="Pre-Disaster Brightness"
                  value={preBrightness}
                  min={0}
                  max={100}
                  step={0.5}
                  onChange={setPreBrightness}
                />
                <SliderField
                  label="Post-Disaster Brightness"
                  value={postBrightness}
                  min={0}
                  max={100}
                  step={0.5}
                  onChange={setPostBrightness}
                />
                <SliderField
                  label="Texture Change"
                  value={textureChange}
                  min={0}
                  max={1.2}
                  step={0.01}
                  onChange={setTextureChange}
                />
                <SliderField
                  label="Edge Density"
                  value={edgeDensity}
                  min={0}
                  max={1.2}
                  step={0.01}
                  onChange={setEdgeDensity}
                />
                <SliderField
                  label="Structural Area Ratio"
                  value={areaRatio}
                  min={0.1}
                  max={1.1}
                  step={0.01}
                  onChange={setAreaRatio}
                />
                <div className="rounded-xl border border-slate-800 bg-navy-950/75 p-3.5 flex flex-col justify-center">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Computed brightness_diff (post − pre)
                  </div>
                  <div
                    className={`mt-1 font-mono text-2xl font-bold ${
                      brightnessDiff < -12
                        ? 'text-red-400'
                        : brightnessDiff < -4
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    {brightnessDiff >= 0 ? '+' : ''}
                    {brightnessDiff.toFixed(1)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right config sidebar */}
        <div className="lg:col-span-4">
          <div className="panel p-5 space-y-4 sticky top-6">
            <h3 className="text-base font-semibold text-white">Assessment Details</h3>

            <div>
              <label className="label-text" htmlFor="assessment-title">
                Incident Title
              </label>
              <input
                id="assessment-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  mode === 'image_cv'
                    ? 'e.g., Harbor Sector 4 Survey'
                    : 'e.g., Demo Feature Profile'
                }
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="assessment-location">
                Location / Region
              </label>
              <input
                id="assessment-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Coastal District B"
                className="input-field"
              />
            </div>

            <div>
              <label className="label-text" htmlFor="disaster-type">
                Disaster Type
              </label>
              <select
                id="disaster-type"
                value={disasterType}
                onChange={(e) => setDisasterType(e.target.value)}
                className="input-field"
              >
                {DISASTER_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text" htmlFor="ml-model">
                {mode === 'image_cv' ? 'Reference ML Model (for comparison)' : 'Primary ML Model'}
              </label>
              <select
                id="ml-model"
                value={modelKey}
                onChange={(e) => setModelKey(e.target.value)}
                className="input-field"
              >
                {(modelsMetadata?.models ?? []).map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.name} ({(m.accuracy * 100).toFixed(1)}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text" htmlFor="assessment-notes">
                Notes (Optional)
              </label>
              <textarea
                id="assessment-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Observation context…"
                className="input-field resize-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2.5 text-xs text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={analyzing || (mode === 'image_cv' && (!beforeImg || !afterImg))}
              className="btn-primary w-full !py-3"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Assessment…
                </>
              ) : (
                <>
                  <ScanSearch className="h-4 w-4" />
                  {mode === 'image_cv' ? 'Analyze Image Pair' : 'Run ML Prediction'}
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Prediction results */}
      {result && (
        <div className="pt-4 border-t border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Latest Assessment Result</h3>
            <span className="text-xs text-emerald-300 inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Saved to SQLite (#{result.id})
            </span>
          </div>
          <AnalysisResultView record={result} />
        </div>
      )}
    </div>
  );
}

function UploadCard({
  label,
  accent,
  info,
  loading,
  inputRef,
  onPick,
  onClear,
}: {
  label: string;
  accent: 'sky' | 'orange';
  info: UploadedImageInfo | null;
  loading: boolean;
  inputRef: React.RefObject<HTMLInputElement>;
  onPick: (file: File | undefined) => void;
  onClear: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const borderClass =
    accent === 'sky'
      ? dragging
        ? 'border-sky-400 bg-sky-500/10'
        : 'border-slate-700/80 hover:border-sky-500/50'
      : dragging
        ? 'border-orange-400 bg-orange-500/10'
        : 'border-slate-700/80 hover:border-orange-500/50';

  return (
    <div className="panel p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span
          className={`text-xs font-semibold uppercase tracking-wider ${
            accent === 'sky' ? 'text-sky-300' : 'text-orange-300'
          }`}
        >
          {label}
        </span>
        {info && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg p-1 text-slate-400 hover:bg-navy-800 hover:text-white"
            aria-label={`Remove ${label}`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/bmp"
        className="hidden"
        onChange={(e) => {
          onPick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {info ? (
        <div className="space-y-2">
          <div className="overflow-hidden rounded-xl border border-slate-700/70 bg-navy-950">
            <img src={info.url} alt={label} className="aspect-[16/10] w-full object-cover" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
            <span>
              {info.width}×{info.height}px
            </span>
            <span>{(info.size_bytes / 1024).toFixed(0)} KB</span>
            <span>Luma: {info.mean_brightness_255.toFixed(0)}/255</span>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            onPick(e.dataTransfer.files?.[0]);
          }}
          className={`flex aspect-[16/10] w-full flex-col items-center justify-center rounded-xl border-2 border-dashed bg-navy-950/60 p-4 text-center transition ${borderClass}`}
        >
          {loading ? (
            <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
          ) : (
            <>
              <Upload className="mb-2 h-7 w-7 text-slate-500" />
              <span className="text-sm font-medium text-slate-200">
                Drop image or click to upload
              </span>
              <span className="mt-1 text-xs text-slate-500">JPG, PNG, WEBP, BMP · max 12 MB</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-navy-950/70 p-3.5">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium text-slate-300">{label}</span>
        <span className="font-mono font-semibold text-sky-300">{value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-sky-500 cursor-pointer"
      />
      <div className="mt-1 flex justify-between text-[10px] font-mono text-slate-500">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}
