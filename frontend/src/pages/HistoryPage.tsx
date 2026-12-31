import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Search, Sprout, Trash2 } from 'lucide-react'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Skeleton } from '@/components/ui/Skeleton'
import { deleteDiagnosis, listDiagnoses, resolveMediaUrl } from '@/services/api'
import type { DiagnosisRecord } from '@/types/plant'

export function HistoryPage() {
  const [items, setItems] = useState<DiagnosisRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [severityFilter, setSeverityFilter] = useState('')

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listDiagnoses({
        severity: severityFilter || undefined,
        limit: 200,
      })
      setItems(res.items)
    } catch {
      setError('Failed to load diagnosis history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [severityFilter])

  const handleDelete = async (id: string) => {
    try {
      await deleteDiagnosis(id)
      setItems((prev) => prev.filter((item) => item.diagnosis_id !== id))
    } catch {
      setError('Could not delete diagnosis record.')
    }
  }

  const filtered = items.filter((item) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      item.crop_name.toLowerCase().includes(q) ||
      item.disease_name.toLowerCase().includes(q) ||
      item.pathogen_type.toLowerCase().includes(q) ||
      item.diagnosis_id.toLowerCase().includes(q)
    )
  })

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Diagnosis History</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Browse, filter, and inspect past leaf pathology scans.
        </p>
      </div>

      {error && <Alert variant="error" title="Error" description={error} />}

      <Card>
        <CardHeader>
          <CardTitle>Filter Records</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by crop, disease, pathogen, or ID..."
              className="pl-9"
            />
          </div>
          <Select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
            <option value="">All Severities</option>
            <option value="Healthy">Healthy</option>
            <option value="Mild">Mild</option>
            <option value="Moderate">Moderate</option>
            <option value="Severe">Severe</option>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Sprout className="h-5 w-5 text-[var(--accent-primary)]" />}
          title="No matching diagnoses"
          description="Try clearing your search filters or scan a new leaf image."
          action={
            <Link to="/scanner">
              <Button>Open Leaf Scanner</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card key={item.diagnosis_id} className="p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <img
                    src={resolveMediaUrl(item.image_url)}
                    alt={item.crop_name}
                    className="h-16 w-16 rounded-xl border border-[var(--border-subtle)] object-cover"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">
                        {item.crop_name} — {item.disease_name}
                      </p>
                      <SeverityBadge severity={item.severity_level} />
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      ID: <span className="font-mono">{item.diagnosis_id}</span> · Pathogen:{' '}
                      {item.pathogen_type} · Confidence: {(item.confidence_score * 100).toFixed(1)}%
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/history/${item.diagnosis_id}`}>
                    <Button variant="secondary" size="sm">
                      Details <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    onClick={() => handleDelete(item.diagnosis_id)}
                    aria-label={`Delete ${item.diagnosis_id}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
