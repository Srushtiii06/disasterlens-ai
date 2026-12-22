export type DamageClass = 'no_damage' | 'minor_damage' | 'major_damage' | 'destroyed';

export type NavPage =
  | 'landing'
  | 'dashboard'
  | 'analyze'
  | 'analytics'
  | 'history'
  | 'about';

export interface ClassMetric {
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface ModelMetric {
  key: string;
  name: string;
  uses_scaling: boolean;
  accuracy: number;
  notebook_accuracy: number;
  precision_macro: number;
  recall_macro: number;
  f1_macro: number;
  confusion_matrix: number[][];
  per_class: Record<DamageClass, ClassMetric>;
  feature_importance: Record<string, number> | null;
}

export interface ModelsMetadata {
  trained_at: string;
  data_source: string;
  disclaimer: string;
  dataset: {
    total_samples: number;
    train_samples: number;
    test_samples: number;
    samples_per_class: number;
    random_seed: number;
    features: string[];
    classes: DamageClass[];
    class_display: Record<DamageClass, string>;
    class_centers: Record<DamageClass, Record<string, number>>;
  };
  models: ModelMetric[];
  feature_stats: Record<
    string,
    Record<DamageClass, { mean: number; std: number; min: number; max: number }>
  >;
  correlation_matrix: {
    columns: string[];
    values: number[][];
  };
  scatter_points: Array<{
    brightness_diff: number;
    edge_density: number;
    texture_change: number;
    area_ratio: number;
    damage_class: DamageClass;
  }>;
}

export interface ModelPredictionEntry {
  key: string;
  name: string;
  accuracy: number;
  predicted_class: DamageClass;
  predicted_label: string;
  confidence: number | null;
  probabilities: Record<DamageClass, number> | null;
}

export interface ImageMetrics {
  before_resolution: string;
  after_resolution: string;
  analysis_resolution: string;
  pre_brightness_255: number;
  post_brightness_255: number;
  brightness_shift_255: number;
  mean_abs_diff: number;
  changed_area_pct: number;
  severe_changed_pct: number;
  ssim_score: number;
  edge_density_pre: number;
  edge_density_post: number;
  edge_density_delta: number;
  laplacian_var_pre: number;
  laplacian_var_post: number;
  significant_regions: number;
  change_index: number;
}

export interface AnalysisRecord {
  id: number;
  created_at: string;
  title: string;
  location: string;
  disaster_type: string;
  mode: 'image_cv' | 'synthetic_ml';
  model_key: string;
  model_name: string;
  predicted_class: DamageClass;
  confidence: number | null;
  severity_score: number | null;
  summary: string;
  explanation: string;
  data_disclaimer: string;
  features: Record<string, number>;
  probabilities: Record<DamageClass, number> | null;
  all_models: ModelPredictionEntry[] | null;
  image_metrics: ImageMetrics | null;
  before_image_url: string | null;
  after_image_url: string | null;
  diff_image_url: string | null;
  notes: string;
}

export interface HistoryStats {
  total_analyses: number;
  by_class: Record<string, number>;
  by_mode: Record<string, number>;
  by_model: Array<{ model_name: string; count: number }>;
  by_disaster_type: Array<{ disaster_type: string; count: number }>;
  avg_confidence: number | null;
  recent_analyses: AnalysisRecord[];
}

export interface AnalyticsPayload {
  history: HistoryStats;
  ml: ModelsMetadata;
}

export interface PredictionResponse {
  analysis: AnalysisRecord;
  consensus: {
    class: DamageClass;
    label: string;
    votes: number;
    total_models: number;
  };
  ml_reference?: ModelPredictionEntry;
}

export interface UploadedImageInfo {
  filename: string;
  url: string;
  width: number;
  height: number;
  size_bytes: number;
  mean_brightness_255: number;
  mean_brightness_100: number;
}

export const CLASS_META: Record<
  DamageClass,
  { label: string; color: string; bg: string; border: string; text: string; short: string }
> = {
  no_damage: {
    label: 'No Damage',
    short: 'Intact',
    color: '#10b981',
    bg: 'bg-emerald-500/15',
    border: 'border-emerald-500/35',
    text: 'text-emerald-300',
  },
  minor_damage: {
    label: 'Minor Damage',
    short: 'Minor',
    color: '#f59e0b',
    bg: 'bg-amber-500/15',
    border: 'border-amber-500/35',
    text: 'text-amber-300',
  },
  major_damage: {
    label: 'Major Damage',
    short: 'Major',
    color: '#f97316',
    bg: 'bg-orange-500/15',
    border: 'border-orange-500/35',
    text: 'text-orange-300',
  },
  destroyed: {
    label: 'Destroyed',
    short: 'Destroyed',
    color: '#ef4444',
    bg: 'bg-red-500/15',
    border: 'border-red-500/35',
    text: 'text-red-300',
  },
};

export const CLASS_ORDER: DamageClass[] = [
  'no_damage',
  'minor_damage',
  'major_damage',
  'destroyed',
];
