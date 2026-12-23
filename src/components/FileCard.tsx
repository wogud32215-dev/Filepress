import { AlertCircle, CheckCircle2, Download, Loader2 } from 'lucide-react'
import type { QueueFile } from '../types/queue'
import { downloadBlob } from '../utils/download'
import { fileKindMeta } from '../utils/fileKind'
import { formatBytes } from '../utils/format'

interface FileCardProps {
  item: QueueFile
}

const STATUS_LABEL: Record<QueueFile['status'], string> = {
  pending: '대기',
  compressing: '압축 중',
  done: '완료',
  error: '오류',
}

function StatusBadge({ item }: { item: QueueFile }) {
  const label = STATUS_LABEL[item.status]
  const base =
    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold'

  if (item.status === 'pending') {
    return (
      <span className={`${base} bg-slate-100 text-slate-600`}>{label}</span>
    )
  }
  if (item.status === 'compressing') {
    return (
      <span className={`${base} bg-sky-100 text-sky-800`}>
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        {label}
      </span>
    )
  }
  if (item.status === 'error') {
    return (
      <span className={`${base} bg-red-100 text-red-800`}>
        <AlertCircle className="h-3.5 w-3.5" aria-hidden />
        {label}
      </span>
    )
  }

  return (
    <span className={`${base} bg-teal-100 text-teal-900`}>
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
      {item.alreadyOptimized ? '이미 최적화됨' : label}
    </span>
  )
}

export function FileCard({ item }: FileCardProps) {
  const canDownload =
    item.status === 'done' && item.resultBlob !== undefined
  const kind = fileKindMeta(item.file.name)
  const KindIcon = kind.icon

  return (
    <article className="group rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm transition hover:border-slate-300/90 hover:shadow-md dark:border-slate-700/80 dark:bg-slate-900/70 dark:hover:border-slate-600">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${kind.chipClass}`}
          >
            <KindIcon className="h-5 w-5" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${kind.chipClass}`}
              >
                {kind.label}
              </span>
            </div>
            <p
              className="mt-1 truncate font-semibold text-slate-900 dark:text-slate-100"
              title={item.file.name}
            >
              {item.file.name}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge item={item} />
              {item.status === 'compressing' && (
                <span className="text-sm font-semibold text-sky-700 tabular-nums">
                  {item.progress}%
                </span>
              )}
            </div>
            {item.status === 'error' && item.errorMessage && (
              <p className="mt-2 text-sm text-red-600">{item.errorMessage}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          disabled={!canDownload}
          onClick={() => {
            if (item.resultBlob) {
              downloadBlob(item.resultBlob, item.file.name)
            }
          }}
          className={[
            'inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:w-auto',
            canDownload
              ? 'bg-slate-900 text-white shadow-sm hover:bg-slate-800'
              : 'cursor-not-allowed bg-slate-100 text-slate-400',
          ].join(' ')}
        >
          <Download className="h-4 w-4" aria-hidden />
          다운로드
        </button>
      </div>

      {(item.status === 'compressing' || item.status === 'done') && (
        <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          {item.status === 'compressing' && (
            <div className="mb-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-500 transition-all duration-300"
                style={{ width: `${item.progress}%` }}
              />
            </div>
          )}
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-800 tabular-nums">
              {formatBytes(item.originalSize)}
            </span>
            {item.status === 'done' && item.compressedSize !== undefined && (
              <>
                <span className="mx-2 text-slate-300">→</span>
                <span className="font-semibold text-teal-700 tabular-nums">
                  {formatBytes(item.compressedSize)}
                </span>
                {!item.alreadyOptimized &&
                  item.reductionPercent !== undefined &&
                  item.reductionPercent > 0 && (
                    <span className="ml-2 inline-flex rounded-full bg-teal-100 px-2 py-0.5 text-xs font-bold text-teal-800">
                      −{item.reductionPercent}%
                    </span>
                  )}
              </>
            )}
          </p>
        </div>
      )}

      {item.status === 'pending' && (
        <p className="mt-3 border-t border-slate-100 pt-3 text-sm text-slate-500 dark:border-slate-800">
          원본{' '}
          <span className="font-medium text-slate-700 tabular-nums">
            {formatBytes(item.originalSize)}
          </span>
        </p>
      )}
    </article>
  )
}