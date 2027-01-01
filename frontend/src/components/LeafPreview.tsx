import type { BoundingBox, SeverityLevel } from '@/types/plant'

interface LeafPreviewProps {
  imageSrc: string
  bbox?: BoundingBox | null
  severity: SeverityLevel
  label: string
  confidence: number
  alt?: string
}

const BOX_COLORS: Record<SeverityLevel, string> = {
  Healthy: '#10b981',
  Mild: '#f59e0b',
  Moderate: '#c2410c',
  Severe: '#e11d48',
}

export function LeafPreview({
  imageSrc,
  bbox,
  severity,
  label,
  confidence,
  alt = 'Scanned plant leaf',
}: LeafPreviewProps) {
  const color = BOX_COLORS[severity]

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tertiary)]">
      <img src={imageSrc} alt={alt} className="block max-h-[420px] w-full object-contain" />
      {bbox && (
        <div
          style={{
            left: `${bbox.x1 * 100}%`,
            top: `${bbox.y1 * 100}%`,
            width: `${bbox.width * 100}%`,
            height: `${bbox.height * 100}%`,
            borderColor: color,
          }}
          className="pointer-events-none absolute rounded-lg border-2 shadow-[0_0_0_1px_rgba(255,255,255,0.3)]"
        >
          <span
            style={{ backgroundColor: color }}
            className={`absolute left-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm ${
              bbox.y1 < 0.08 ? 'top-1.5' : '-top-6'
            }`}
          >
            {label} ({Math.round(confidence * 100)}%) · {severity}
          </span>
        </div>
      )}
    </div>
  )
}
