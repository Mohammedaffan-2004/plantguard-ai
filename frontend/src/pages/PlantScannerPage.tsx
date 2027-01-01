import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  AlertTriangle,
  Bug,
  Camera,
  CheckCircle2,
  Download,
  FlaskConical,
  Leaf,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
  Video,
  VideoOff,
} from 'lucide-react'
import { LeafPreview } from '@/components/LeafPreview'
import { SeverityBadge } from '@/components/SeverityBadge'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { getFriendlyApiError, getReportPdfUrl, resolveMediaUrl, scanLeafImage } from '@/services/api'
import type { DiagnosisRecord } from '@/types/plant'

const SAMPLE_LEAVES: { label: string; filename: string; base: string; spot?: string; spotCount?: number }[] = [
  { label: 'Sample: Healthy Leaf', filename: 'sample_healthy_leaf.png', base: '#15803d' },
  { label: 'Sample: Early Blight', filename: 'sample_early_blight.png', base: '#4d7c0f', spot: '#78350f', spotCount: 8 },
  { label: 'Sample: Powdery Mildew', filename: 'sample_powdery_mildew.png', base: '#166534', spot: '#f1f5f9', spotCount: 9 },
]

function buildSampleLeafFile(preset: (typeof SAMPLE_LEAVES)[number]): Promise<File> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#f6f9f6'
    ctx.fillRect(0, 0, 256, 256)
    ctx.fillStyle = preset.base
    ctx.beginPath()
    ctx.ellipse(128, 128, 62, 92, 0.25, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#dcfce7'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(106, 205)
    ctx.lineTo(150, 52)
    ctx.stroke()
    if (preset.spot && preset.spotCount) {
      ctx.fillStyle = preset.spot
      for (let i = 0; i < preset.spotCount; i++) {
        const x = 96 + ((i * 29) % 64)
        const y = 78 + ((i * 37) % 100)
        ctx.beginPath()
        ctx.arc(x, y, 8 + (i % 6), 0, Math.PI * 2)
        ctx.fill()
      }
    }
    canvas.toBlob(
      (blob) => resolve(new File([blob!], preset.filename, { type: 'image/png' })),
      'image/png'
    )
  })
}

export function PlantScannerPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [confidence, setConfidence] = useState<number>(0.35)
  const [scanning, setScanning] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<DiagnosisRecord | null>(null)

  const handleFileSelected = (file: File) => {
    setError(null)
    setResult(null)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelected(file)
  }

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileSelected(file)
  }

  const startCamera = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      setCameraActive(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      }, 50)
    } catch {
      setError('Camera access denied or unavailable. Please upload a leaf image instead.')
    }
  }

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCameraActive(false)
  }

  const captureFromCamera = () => {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], `leaf-capture-${Date.now()}.jpg`, { type: 'image/jpeg' })
          handleFileSelected(file)
          stopCamera()
        }
      },
      'image/jpeg',
      0.92
    )
  }

  const handleAnalyze = async () => {
    if (!selectedFile) return
    setScanning(true)
    setError(null)
    try {
      const record = await scanLeafImage(selectedFile, confidence)
      setResult(record)
    } catch (err: unknown) {
      setError(getFriendlyApiError(err, 'Leaf analysis failed while waking the AI engine. Please retry.'))
    } finally {
      setScanning(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Plant Leaf Disease Scanner</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Upload a clear close-up leaf photo, pick a sample leaf, or capture with your camera.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_LEAVES.map((preset) => (
            <button
              key={preset.filename}
              type="button"
              onClick={async () => {
                const file = await buildSampleLeafFile(preset)
                handleFileSelected(file)
              }}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {error && <Alert variant="error" title="Scan Error" description={error} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Upload / Camera */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
              Leaf Image Input
            </CardTitle>
            <CardDescription>Supports JPG, PNG, WEBP up to 10 MB</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-secondary)] p-6 text-center transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--accent-soft)]/40"
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold">Drag &amp; drop a leaf photo here</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">or click to browse from device</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onFileChange}
                className="hidden"
              />
            </div>

            <div className="flex gap-2">
              {!cameraActive ? (
                <Button variant="secondary" className="w-full" onClick={startCamera}>
                  <Video className="h-4 w-4" />
                  Use Live Camera
                </Button>
              ) : (
                <>
                  <Button className="flex-1" onClick={captureFromCamera}>
                    <Camera className="h-4 w-4" />
                    Capture Leaf
                  </Button>
                  <Button variant="secondary" onClick={stopCamera}>
                    <VideoOff className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>

            {cameraActive && (
              <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
                <video ref={videoRef} autoPlay playsInline muted className="w-full" />
              </div>
            )}

            {previewUrl && !cameraActive && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[var(--text-muted)]">Selected Preview</p>
                <img
                  src={previewUrl}
                  alt="Leaf preview"
                  className="max-h-56 w-full rounded-xl border border-[var(--border-subtle)] object-contain bg-[var(--bg-tertiary)]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">Confidence Alert Threshold</span>
                <span className="font-mono text-[var(--accent-primary)]">{Math.round(confidence * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.9}
                step={0.05}
                value={confidence}
                onChange={(e) => setConfidence(parseFloat(e.target.value))}
                className="w-full accent-emerald-700"
              />
            </div>

            <Button
              className="w-full"
              disabled={!selectedFile || scanning}
              onClick={handleAnalyze}
            >
              {scanning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Leaf Pathology...
                </>
              ) : (
                <>
                  <Leaf className="h-4 w-4" />
                  Predict Plant Disease
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Right: Results */}
        <div className="space-y-6 lg:col-span-7">
          {!result ? (
            <Card className="flex min-h-[420px] items-center justify-center p-8 text-center">
              <div className="max-w-md space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <FlaskConical className="h-7 w-7" />
                </div>
                <h3 className="text-lg font-semibold">Ready for Leaf Diagnostics</h3>
                <p className="text-sm text-[var(--text-muted)]">
                  Upload a leaf image (Tomato, Potato, Apple, Corn, Grape, Pepper, etc.) and click{' '}
                  <strong>Predict Plant Disease</strong> to view pathogen classification, lesion metrics,
                  and organic/chemical treatment steps.
                </p>
              </div>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle className="text-xl">
                        {result.crop_name} — {result.disease_name}
                      </CardTitle>
                      <SeverityBadge severity={result.severity_level} />
                    </div>
                    <CardDescription className="mt-1">
                      Pathogen: <strong>{result.pathogen_type}</strong> · Confidence:{' '}
                      <strong>{(result.confidence_score * 100).toFixed(1)}%</strong> · ID:{' '}
                      <span className="font-mono">{result.diagnosis_id}</span>
                    </CardDescription>
                  </div>
                  <a
                    href={getReportPdfUrl(result.diagnosis_id)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button variant="secondary" size="sm">
                      <Download className="h-4 w-4" />
                      PDF Report
                    </Button>
                  </a>
                </CardHeader>
                <CardContent className="space-y-4">
                  {result.uncertainty_warning && (
                    <Alert
                      variant="warning"
                      title="Low Confidence Notice"
                      description={result.uncertainty_warning}
                    />
                  )}

                  <LeafPreview
                    imageSrc={resolveMediaUrl(result.image_url)}
                    bbox={result.lesion_bbox}
                    severity={result.severity_level}
                    label={result.disease_name}
                    confidence={result.confidence_score}
                  />

                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {result.clinical_summary}
                  </p>

                  {/* Leaf Health Metrics */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                      <p className="text-[11px] text-[var(--text-muted)]">Green Foliage</p>
                      <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        {result.leaf_metrics.green_health_ratio.toFixed(1)}%
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                      <p className="text-[11px] text-[var(--text-muted)]">Lesion / Spots</p>
                      <p className="text-lg font-bold text-rose-600 dark:text-rose-400">
                        {result.leaf_metrics.lesion_area_percent.toFixed(1)}%
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                      <p className="text-[11px] text-[var(--text-muted)]">Chlorosis</p>
                      <p className="text-lg font-bold text-amber-600 dark:text-amber-400">
                        {result.leaf_metrics.chlorosis_percent.toFixed(1)}%
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3">
                      <p className="text-[11px] text-[var(--text-muted)]">Severity Score</p>
                      <p className="text-lg font-bold text-[var(--accent-primary)]">
                        {result.leaf_metrics.severity_score.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  {/* Top-3 Differential Predictions */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Top-3 Differential Predictions
                    </p>
                    <div className="space-y-2">
                      {result.top_predictions.map((pred, i) => (
                        <div
                          key={`${pred.raw_label}-${i}`}
                          className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-[11px] font-bold text-[var(--accent-primary)]">
                              {i + 1}
                            </span>
                            <span className="font-semibold">
                              {pred.crop} — {pred.disease}
                            </span>
                            <span className="text-[var(--text-muted)]">({pred.pathogen_type})</span>
                          </div>
                          <span className="font-mono font-semibold text-[var(--accent-primary)]">
                            {(pred.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Agronomic Treatment Plan */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-[var(--accent-primary)]" />
                    Agronomic Treatment &amp; Prevention Plan
                  </CardTitle>
                  <CardDescription>{result.recommendations.quarantine_advice}</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Organic &amp; Bio-Control Remedies
                    </p>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--text-secondary)]">
                      {result.recommendations.organic_remedies.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)]">
                      <FlaskConical className="h-4 w-4" />
                      Targeted Chemical Treatments
                    </p>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--text-secondary)]">
                      {result.recommendations.chemical_treatments.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                      <Leaf className="h-4 w-4 text-[var(--accent-primary)]" />
                      Cultural &amp; Preventive Practices
                    </p>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--text-secondary)]">
                      {result.recommendations.cultural_practices.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-600 dark:text-amber-400">
                      <Bug className="h-4 w-4" />
                      Spread &amp; Risk Warnings
                    </p>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--text-secondary)]">
                      {result.recommendations.spread_warnings.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="md:col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--accent-soft)]/50 p-3 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]">
                      <AlertTriangle className="h-3.5 w-3.5" /> Disclaimer:
                    </span>{' '}
                    {result.recommendations.disclaimer}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
