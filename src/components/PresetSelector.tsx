import { Check } from 'lucide-react'
import type { PresetDefinition, PresetId } from '../compressors/presets'

interface PresetSelectorProps {
  presets: PresetDefinition[]
  selectedId: PresetId
  onSelect: (id: PresetId) => void
  disabled?: boolean
}

export function PresetSelector({
  presets,
  selectedId,
  onSelect,
  disabled,
}: PresetSelectorProps) {
  return (
    <div
      className="grid gap-2.5 sm:grid-cols-3"
      role="radiogroup"
      aria-label="압축 강도"
    >
      {presets.map((preset) => {
        const active = preset.id === selectedId
        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onSelect(preset.id)}
            className={[
              'relative rounded-2xl border px-4 py-3.5 text-left transition-all duration-200',
              'focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:outline-none',
              disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer',
              active
                ? 'border-teal-500/80 bg-gradient-to-br from-teal-50 to-white shadow-md shadow-teal-500/10 ring-1 ring-teal-500/20 dark:from-teal-950/50 dark:to-slate-900/80 dark:shadow-teal-500/5'
                : 'border-slate-200/90 bg-white/80 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-slate-600 dark:hover:bg-slate-900/70',
            ].join(' ')}
          >
            {active && (
              <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-white shadow-sm">
                <Check className="h-3 w-3 stroke-[3]" aria-hidden />
              </span>
            )}
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {preset.label}
              </span>
              {preset.id === 'balanced' && (
                <span className="shrink-0 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                  추천
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {preset.subtitle}
            </p>
          </button>
        )
      })}
    </div>
  )
}