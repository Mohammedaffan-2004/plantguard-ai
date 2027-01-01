import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  Sprout,
} from 'lucide-react'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { getAnalytics, getExportCsvUrl, getFriendlyApiError, getHealth, resolveMediaUrl } from '@/services/api'
import type { AnalyticsSummary, HealthResponse } from '@/types/plant'

export function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null)
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [a, h] = await Promise.all([getAnalytics(), getHealth()])
        if (active) {
          setAnalytics(a)
          setHealth(h)
        }
      } catch (err) {
        if (active) {
          setError(getFriendlyApiError(err, 'Waking up Render AI backend — refresh in a few seconds if cold-starting.'))
        }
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
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Botanical Hero Banner */}
      <div
        style={{ background: 'var(--hero-gradient)' }}
        className="relative overflow-hidden rounded-2xl p-6 text-white shadow-lg shadow-emerald-900/15 sm:p-8"
      >
        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI-Based Plant Disease Prediction</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              PlantGuard AI Diagnostic Studio
            </h1>
            <p className="max-w-xl text-sm text-emerald-50">
              Upload or capture a plant leaf photo for instant disease classification across
              14 crops, lesion severity grading, and organic or targeted treatment plans.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/scanner">
              <Button className="bg-white text-emerald-800 hover:bg-emerald-50 shadow-sm">
                <Camera className="h-4 w-4" />
                Scan Leaf Now
              </Button>
            </Link>
            <a href={getExportCsvUrl()}>
              <Button
                variant="secondary"
                className="border-white/30 bg-white/15 text-white hover:bg-white/25"
              >
                Export CSV
              </Button>
            </a>
          </div>
        </div>
      </div>

      {error && <Alert variant="error" title="Backend Connection Issue" description={error} />}

      {health && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              API Online · <strong className="text-[var(--text-primary)]">{health.app_name}</strong> ({health.environment})
            </span>
          </div>
          <span className="font-mono text-[var(--text-muted)]">DB: {health.database}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)
        ) : (
          <>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Leaf Scans</CardDescription>
                <CardTitle className="flex items-center justify-between text-2xl">
                  <span>{analytics?.total_diagnoses ?? 0}</span>
                  <Sprout className="h-5 w-5 text-[var(--accent-primary)]" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-muted)]">
                Avg AI confidence: {((analytics?.average_confidence ?? 0) * 100).toFixed(1)}%
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Healthy Leaves</CardDescription>
                <CardTitle className="flex items-center justify-between text-2xl text-emerald-600 dark:text-emerald-400">
                  <span>{analytics?.healthy_count ?? 0}</span>
                  <CheckCircle2 className="h-5 w-5" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-muted)]">
                No active pathogen detected
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Diseased Leaves</CardDescription>
                <CardTitle className="flex items-center justify-between text-2xl text-amber-600 dark:text-amber-400">
                  <span>{analytics?.diseased_count ?? 0}</span>
                  <AlertTriangle className="h-5 w-5" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-muted)]">
                Fungal, bacterial, viral, or pest stress
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Severe Cases</CardDescription>
                <CardTitle className="flex items-center justify-between text-2xl text-rose-600 dark:text-rose-400">
                  <span>{analytics?.severe_count ?? 0}</span>
                  <ShieldAlert className="h-5 w-5" />
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-muted)]">
                High lesion coverage requiring action
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Recent Diagnoses */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--accent-primary)]" />
              Recent Leaf Diagnoses
            </CardTitle>
            <CardDescription>Latest crop health assessments and pathogen detections</CardDescription>
          </div>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : !analytics || analytics.recent_diagnoses.length === 0 ? (
            <EmptyState
              icon={<Sprout className="h-5 w-5 text-[var(--accent-primary)]" />}
              title="No leaf scans recorded yet"
              description="Upload a tomato, potato, apple, or corn leaf image in the Leaf Scanner to get started."
              action={
                <Link to="/scanner">
                  <Button>Open Leaf Scanner</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {analytics.recent_diagnoses.map((item) => (
                <Link
                  key={item.diagnosis_id}
                  to={`/history/${item.diagnosis_id}`}
                  className="flex flex-col gap-3 py-3 transition-colors hover:bg-[var(--bg-tertiary)]/50 sm:flex-row sm:items-center sm:justify-between sm:px-2 sm:rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(item.image_url)}
                      alt={item.crop_name}
                      className="h-12 w-12 rounded-xl border border-[var(--border-subtle)] object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {item.crop_name} — {item.disease_name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {item.pathogen_type} · {Math.round(item.confidence_score * 100)}% confidence ·{' '}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <SeverityBadge severity={item.severity_level} />
                    <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
