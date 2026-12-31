import { useEffect, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { getReportPdfUrl, listDiagnoses } from '@/services/api'
import type { DiagnosisRecord } from '@/types/plant'

export function ReportsPage() {
  const [items, setItems] = useState<DiagnosisRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const res = await listDiagnoses({ limit: 100 })
        if (active) setItems(res.items)
      } catch {
        if (active) setError('Failed to load diagnostic reports.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">PDF Agronomic Reports</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Download printable PDF diagnostic reports with lesion metrics and treatment plans.
        </p>
      </div>

      {error && <Alert variant="error" title="Error" description={error} />}

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5 text-[var(--accent-primary)]" />}
          title="No reports available"
          description="Complete a leaf scan in the Leaf Scanner to generate your first PDF report."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
              Available Diagnostic Reports ({items.length})
            </CardTitle>
            <CardDescription>Generated dynamically by FastAPI + FPDF2</CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--border-subtle)]">
            {items.map((item) => (
              <div
                key={item.diagnosis_id}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {item.crop_name} — {item.disease_name}
                    </span>
                    <SeverityBadge severity={item.severity_level} />
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    <span className="font-mono">{item.diagnosis_id}</span> ·{' '}
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>
                <a href={getReportPdfUrl(item.diagnosis_id)} target="_blank" rel="noreferrer">
                  <Button variant="secondary" size="sm">
                    <Download className="h-4 w-4" />
                    Download PDF
                  </Button>
                </a>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
