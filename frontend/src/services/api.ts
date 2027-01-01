import axios from 'axios'
import type {
  AnalyticsSummary,
  DiagnosisListResponse,
  DiagnosisRecord,
  HealthResponse,
  ModelStatusResponse,
  SupportedCropsResponse,
} from '@/types/plant'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
const API_V1 = `${API_BASE}/api/v1`

const client = axios.create({
  baseURL: API_V1,
  timeout: 45000,
})

export function getFriendlyApiError(err: unknown, fallback = 'AI engine is waking up or temporarily unreachable.'): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail
    if (typeof detail === 'string' && detail.trim()) return detail
    if (err.code === 'ECONNABORTED') return 'Request timed out while waking the AI engine. Please retry.'
  }
  return fallback
}

export function getExportCsvUrl(): string {
  return `${API_V1}/diagnoses/export.csv`
}

export function resolveMediaUrl(path: string): string {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`
}

export async function getHealth(): Promise<HealthResponse> {
  const { data } = await client.get<HealthResponse>('/health')
  return data
}

export async function getModelStatus(): Promise<ModelStatusResponse> {
  const { data } = await client.get<ModelStatusResponse>('/models/status')
  return data
}

export async function getSupportedCrops(): Promise<SupportedCropsResponse> {
  const { data } = await client.get<SupportedCropsResponse>('/crops')
  return data
}

export interface FieldContextInput {
  cropHint?: string
  growthStage?: string
  temperatureC?: number
  humidityPct?: number
  symptoms?: string[]
}

export async function scanLeafImage(
  file: File,
  confidenceThreshold = 0.35,
  field?: FieldContextInput
): Promise<DiagnosisRecord> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('confidence_threshold', String(confidenceThreshold))
  if (field?.cropHint) formData.append('crop_hint', field.cropHint)
  if (field?.growthStage) formData.append('growth_stage', field.growthStage)
  if (field?.temperatureC !== undefined) formData.append('temperature_c', String(field.temperatureC))
  if (field?.humidityPct !== undefined) formData.append('humidity_pct', String(field.humidityPct))
  if (field?.symptoms?.length) formData.append('symptoms', field.symptoms.join(', '))
  const { data } = await client.post<DiagnosisRecord>('/diagnoses/scan', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function listDiagnoses(params?: {
  severity?: string
  crop?: string
  limit?: number
}): Promise<DiagnosisListResponse> {
  const { data } = await client.get<DiagnosisListResponse>('/diagnoses', { params })
  return data
}

export async function getDiagnosis(diagnosisId: string): Promise<DiagnosisRecord> {
  const { data } = await client.get<DiagnosisRecord>(`/diagnoses/${diagnosisId}`)
  return data
}

export async function deleteDiagnosis(diagnosisId: string): Promise<void> {
  await client.delete(`/diagnoses/${diagnosisId}`)
}

export function getReportPdfUrl(diagnosisId: string): string {
  return `${API_V1}/diagnoses/${diagnosisId}/report`
}

export async function getAnalytics(): Promise<AnalyticsSummary> {
  const { data } = await client.get<AnalyticsSummary>('/analytics')
  return data
}
