export type SeverityLevel = 'Healthy' | 'Mild' | 'Moderate' | 'Severe'

export type PathogenType =
  | 'Healthy'
  | 'Fungal'
  | 'Bacterial'
  | 'Viral'
  | 'Oomycete'
  | 'Pest / Mite'
  | 'Unknown'

export interface BoundingBox {
  x1: number
  y1: number
  x2: number
  y2: number
  width: number
  height: number
}

export interface DiseasePrediction {
  raw_label: string
  crop: string
  disease: string
  is_healthy: boolean
  confidence: number
  pathogen_type: PathogenType
}

export interface LeafHealthMetrics {
  green_health_ratio: number
  lesion_area_percent: number
  chlorosis_percent: number
  severity_score: number
}

export interface AgronomicRecommendation {
  pathogen_type: PathogenType
  organic_remedies: string[]
  chemical_treatments: string[]
  cultural_practices: string[]
  spread_warnings: string[]
  quarantine_advice: string
  disclaimer: string
}

export interface ModelInfo {
  classifier_model: string
  leaf_analyzer: string
  inference_mode: string
}

export interface DiagnosisRecord {
  diagnosis_id: string
  image_url: string
  crop_name: string
  disease_name: string
  is_healthy: boolean
  severity_level: SeverityLevel
  confidence_score: number
  pathogen_type: PathogenType
  uncertainty_warning?: string | null
  clinical_summary: string
  top_predictions: DiseasePrediction[]
  leaf_metrics: LeafHealthMetrics
  lesion_bbox?: BoundingBox | null
  recommendations: AgronomicRecommendation
  model_info: ModelInfo
  created_at: string
}

export interface DiagnosisListResponse {
  items: DiagnosisRecord[]
  total: number
}

export interface CropCount {
  crop: string
  count: number
}

export interface SeverityCount {
  severity: string
  count: number
}

export interface PathogenCount {
  pathogen: string
  count: number
}

export interface DailyActivityPoint {
  date: string
  healthy: number
  diseased: number
  total: number
}

export interface AnalyticsSummary {
  total_diagnoses: number
  healthy_count: number
  diseased_count: number
  severe_count: number
  average_confidence: number
  crop_distribution: CropCount[]
  severity_distribution: SeverityCount[]
  pathogen_distribution: PathogenCount[]
  recent_activity: DailyActivityPoint[]
  recent_diagnoses: DiagnosisRecord[]
}

export interface SupportedCropInfo {
  crop: string
  diseases: string[]
}

export interface SupportedCropsResponse {
  total_crops: number
  crops: SupportedCropInfo[]
}

export interface HealthResponse {
  status: string
  app_name: string
  environment: string
  database: string
  timestamp: string
}

export interface ModelStatusResponse {
  classifier: Record<string, string>
}
