import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bug, CheckCircle2, Download, FlaskConical, Leaf } from 'lucide-react'
import { LeafPreview } from '@/components/LeafPreview'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { getDiagnosis, getReportPdfUrl, resolveMediaUrl } from '@/services/api'
import type { DiagnosisRecord } from '@/types/plant'

export function DiagnosisDetailPage() {
  const { diagnosisId } = useParams<{ diagnosisId: string }>()
  const [record, setRecord] = useState<DiagnosisRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!diagnosisId) return
    let active = true
    async function load() {
      try {
        const data = await getDiagnosis(diagnosisId!)
        if (active) setRecord(data)
      } catch {
        if (active) setError('Diagnosis record not found.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [diagnosisId])

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (error || !record) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Alert variant="error" title="Not Found" description={error || 'Record unavailable'} />
        <Link to="/history">
          <Button variant="secondary">
            <ArrowLeft className="h-4 w-4" /> Back to History
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/history">
          <Button variant="secondary" size="sm">
            <ArrowLeft className="h-4 w-4" /> Back to History
          </Button>
        </Link>
        <a href={getReportPdfUrl(record.diagnosis_id)} target="_blank" rel="noreferrer">
          <Button size="sm">
            <Download className="h-4 w-4" /> Download PDF Report
          </Button>
        </a>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="text-xl">
              {record.crop_name} — {record.disease_name}
            </CardTitle>
            <SeverityBadge severity={record.severity_level} />
          </div>
          <CardDescription>
            ID: <span className="font-mono">{record.diagnosis_id}</span> · Pathogen:{' '}
            {record.pathogen_type} · Confidence: {(record.confidence_score * 100).toFixed(1)}% ·{' '}
            {new Date(record.created_at).toLocaleString()}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <LeafPreview
            imageSrc={resolveMediaUrl(record.image_url)}
            bbox={record.lesion_bbox}
            severity={record.severity_level}
            label={record.disease_name}
            confidence={record.confidence_score}
          />
          <p className="text-sm text-[var(--text-secondary)]">{record.clinical_summary}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Agronomic Treatment Plan</CardTitle>
          <CardDescription>{record.recommendations.quarantine_advice}</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Organic Remedies
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              {record.recommendations.organic_remedies.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)]">
              <FlaskConical className="h-4 w-4" /> Chemical Treatments
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              {record.recommendations.chemical_treatments.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <Leaf className="h-4 w-4 text-[var(--accent-primary)]" /> Cultural Practices
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              {record.recommendations.cultural_practices.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-600 dark:text-amber-400">
              <Bug className="h-4 w-4" /> Spread Warnings
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
              {record.recommendations.spread_warnings.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
