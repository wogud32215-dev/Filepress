import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from '../theme/useTheme'
import type { ThemeMode } from '../theme/theme'

const MODES: Array<{ id: ThemeMode; icon: typeof Sun; label: string }> = [
  { id: 'light', icon: Sun, label: '라이트' },
  { id: 'dark', icon: Moon, label: '다크' },
  { id: 'system', icon: Monitor, label: '시스템' },
]

export function ThemeToggle() {
  const { mode, setMode } = useTheme()

  return (
    <div
      className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/80 p-1 shadow-sm backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-900/80"
      role="group"
      aria-label="테마 선택"
    >
      {MODES.map(({ id, icon: Icon, label }) => {
        const active = mode === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            title={label}
            aria-label={label}
            aria-pressed={active}
            className={[
              'flex h-9 w-9 items-center justify-center rounded-full transition-all',
              'focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:outline-none',
              active
                ? 'bg-slate-900 text-white shadow-sm dark:bg-teal-500 dark:text-slate-950'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100',
            ].join(' ')}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </button>
        )
      })}
    </div>
  )
}