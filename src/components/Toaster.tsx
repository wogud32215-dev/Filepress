import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import type { ToastItem } from '../toast/types'

interface ToasterProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

export function Toaster({ toasts, onDismiss }: ToasterProps) {
  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed top-4 right-4 left-4 z-[100] flex flex-col gap-2 sm:top-6 sm:right-6 sm:left-auto sm:w-[min(100vw-2rem,22rem)]"
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem
  onDismiss: (id: string) => void
}) {
  const styles = variantStyles(toast.variant)
  const Icon = styles.icon

  return (
    <div
      className={[
        'toast-enter pointer-events-auto flex gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md',
        styles.shell,
      ].join(' ')}
      role="status"
    >
      <div
        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${styles.iconWrap}`}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          {toast.title}
        </p>
        {toast.description && (
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {toast.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 rounded-lg p-1 text-slate-400 transition hover:bg-black/5 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
        aria-label="알림 닫기"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  )
}

function variantStyles(variant: ToastItem['variant']): {
  icon: typeof Info
  shell: string
  iconWrap: string
} {
  switch (variant) {
    case 'success':
      return {
        icon: CheckCircle2,
        shell:
          'border-teal-200/90 bg-white/95 dark:border-teal-500/30 dark:bg-slate-900/95',
        iconWrap:
          'bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300',
      }
    case 'error':
      return {
        icon: AlertCircle,
        shell:
          'border-red-200/90 bg-white/95 dark:border-red-500/30 dark:bg-slate-900/95',
        iconWrap: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
      }
    default:
      return {
        icon: Info,
        shell:
          'border-slate-200/90 bg-white/95 dark:border-slate-600/50 dark:bg-slate-900/95',
        iconWrap:
          'bg-slate-100 text-slate-700 dark:bg-slate-700/50 dark:text-slate-200',
      }
  }
}