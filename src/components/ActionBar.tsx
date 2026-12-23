import { Archive, Loader2, Play, Trash2 } from 'lucide-react'

interface ActionBarProps {
  onCompressAll: () => void
  onDownloadZip: () => void
  onClear: () => void
  compressDisabled: boolean
  zipDisabled: boolean
  clearDisabled: boolean
  isCompressing: boolean
}

export function ActionBar({
  onCompressAll,
  onDownloadZip,
  onClear,
  compressDisabled,
  zipDisabled,
  clearDisabled,
  isCompressing,
}: ActionBarProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
      <button
        type="button"
        onClick={onCompressAll}
        disabled={compressDisabled}
        className={[
          'inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold shadow-sm transition-all sm:flex-none',
          'focus-visible:ring-2 focus-visible:ring-teal-500/50 focus-visible:outline-none',
          isCompressing
            ? 'cursor-wait bg-teal-700 text-white'
            : 'bg-teal-600 text-white hover:bg-teal-700 hover:shadow-md active:scale-[0.98]',
          compressDisabled && !isCompressing
            ? 'cursor-not-allowed opacity-50'
            : '',
        ].join(' ')}
      >
        {isCompressing ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Play className="h-4 w-4 fill-current" aria-hidden />
        )}
        {isCompressing ? '압축하는 중…' : '전체 압축 시작'}
      </button>
      <button
        type="button"
        onClick={onDownloadZip}
        disabled={zipDisabled}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200/90 bg-white px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-slate-400/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none dark:border-slate-600 dark:bg-slate-900/60 dark:text-slate-100 dark:hover:bg-slate-800/80"
      >
        <Archive className="h-4 w-4" aria-hidden />
        ZIP 다운로드
      </button>
      <button
        type="button"
        onClick={onClear}
        disabled={clearDisabled}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-transparent px-5 py-3 text-sm font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-300/50 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
      >
        <Trash2 className="h-4 w-4" aria-hidden />
        목록 비우기
      </button>
    </div>
  )
}