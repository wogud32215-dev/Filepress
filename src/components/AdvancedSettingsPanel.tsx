import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import type { ImagePresetOptions } from '../compressors/presets'

interface AdvancedSettingsPanelProps {
  baseOptions: ImagePresetOptions
  overrides: Partial<ImagePresetOptions>
  onChange: (patch: Partial<ImagePresetOptions>) => void
  onReset: () => void
  disabled?: boolean
}

export function AdvancedSettingsPanel({
  baseOptions,
  overrides,
  onChange,
  onReset,
  disabled,
}: AdvancedSettingsPanelProps) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  const maxWidth = overrides.maxWidth ?? baseOptions.maxWidth
  const maxHeight = overrides.maxHeight ?? baseOptions.maxHeight
  const jpegPct = Math.round(
    (overrides.jpegQuality ?? baseOptions.jpegQuality) * 100,
  )
  const webpPct = Math.round(
    (overrides.webpQuality ?? baseOptions.webpQuality) * 100,
  )
  const pdfLongEdge = overrides.pdfMaxLongEdge ?? baseOptions.pdfMaxLongEdge

  const hasCustom =
    overrides.maxWidth !== undefined ||
    overrides.maxHeight !== undefined ||
    overrides.jpegQuality !== undefined ||
    overrides.webpQuality !== undefined ||
    overrides.pdfMaxLongEdge !== undefined

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-slate-800 disabled:opacity-50"
      >
        <span>
          고급 설정
          {hasCustom && (
            <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800 uppercase">
              사용자 지정
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden
        />
      </button>
      {open && (
        <div id={panelId} className="space-y-4 border-t border-slate-200/80 px-4 py-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberField
              label="최대 가로 (px)"
              value={maxWidth}
              min={320}
              max={8192}
              step={10}
              onChange={(v) => onChange({ maxWidth: v })}
            />
            <NumberField
              label="최대 세로 (px)"
              value={maxHeight}
              min={320}
              max={8192}
              step={10}
              onChange={(v) => onChange({ maxHeight: v })}
            />
            <NumberField
              label="JPEG 화질 (%)"
              value={jpegPct}
              min={40}
              max={100}
              step={1}
              onChange={(v) => onChange({ jpegQuality: v / 100 })}
            />
            <NumberField
              label="WebP 화질 (%)"
              value={webpPct}
              min={40}
              max={100}
              step={1}
              onChange={(v) => onChange({ webpQuality: v / 100 })}
            />
            <NumberField
              label="PDF 사진 긴 변 (px)"
              value={pdfLongEdge}
              min={480}
              max={4096}
              step={10}
              className="sm:col-span-2"
              onChange={(v) => onChange({ pdfMaxLongEdge: v })}
            />
          </div>
          <button
            type="button"
            disabled={disabled || !hasCustom}
            onClick={onReset}
            className="text-xs font-medium text-slate-500 underline-offset-2 hover:text-teal-700 hover:underline disabled:opacity-40"
          >
            프리셋 기본값으로 되돌리기
          </button>
        </div>
      )}
    </div>
  )
}

function NumberField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  className = '',
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  className?: string
}) {
  return (
    <label className={`block text-xs font-medium text-slate-600 ${className}`}>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (Number.isFinite(n)) {
            onChange(Math.min(max, Math.max(min, n)))
          }
        }}
        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 tabular-nums outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/25"
      />
    </label>
  )
}