import { useEffect, useState } from 'react'
import { Cpu, Database, Sprout } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { getHealth, getModelStatus, getSupportedCrops } from '@/services/api'
import type { HealthResponse, ModelStatusResponse, SupportedCropInfo } from '@/types/plant'

export function AboutSettingsPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [models, setModels] = useState<ModelStatusResponse | null>(null)
  const [crops, setCrops] = useState<SupportedCropInfo[]>([])

  useEffect(() => {
    let active = true
    Promise.all([getHealth(), getModelStatus(), getSupportedCrops()])
      .then(([h, m, c]) => {
        if (!active) return
        setHealth(h)
        setModels(m)
        setCrops(c.crops)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Supported Crops &amp; Model Info</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          PlantGuard AI uses MobileNetV2 fine-tuned on PlantVillage (38 classes across 14 crops).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[var(--accent-primary)]" />
              AI Classifier Status
            </CardTitle>
            <CardDescription>Hugging Face Transformers + PyTorch</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <p>
              <strong>Model ID:</strong>{' '}
              <span className="font-mono text-[var(--accent-primary)]">
                {models?.classifier?.model || 'linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification'}
              </span>
            </p>
            <p>
              <strong>Load State:</strong> {models?.classifier?.loaded || 'lazy'}
            </p>
            <p>
              <strong>Supported Crops:</strong> {crops.length || 14}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[var(--accent-primary)]" />
              Backend &amp; Persistence
            </CardTitle>
            <CardDescription>FastAPI + MongoDB / SQLite Fallback</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <p>
              <strong>Service:</strong> {health?.app_name || 'PlantGuard AI'}
            </p>
            <p>
              <strong>Environment:</strong> {health?.environment || 'unknown'}
            </p>
            <p>
              <strong>Database:</strong>{' '}
              <span className="font-mono">{health?.database || 'checking...'}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-[var(--accent-primary)]" />
            Supported Crops &amp; Detectable Conditions ({crops.length})
          </CardTitle>
          <CardDescription>
            Best accuracy is achieved with a single leaf centered on a clean background in daylight.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {crops.map((item) => (
            <div
              key={item.crop}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5"
            >
              <p className="text-sm font-semibold text-[var(--accent-primary)]">{item.crop}</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-[var(--text-secondary)]">
                {item.diseases.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
