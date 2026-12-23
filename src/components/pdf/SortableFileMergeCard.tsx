import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { FileText, GripVertical, Loader2, X } from 'lucide-react'
import { formatBytes } from '../../utils/format'

export type MergeFileEntry = {
  id: string
  file: File
  pageCount: number | null
  loadingPages: boolean
  error?: string
}

interface SortableFileMergeCardProps {
  item: MergeFileEntry
  index: number
  onRemove: (id: string) => void
  disabled?: boolean
}

export function SortableFileMergeCard({
  item,
  index,
  onRemove,
  disabled,
}: SortableFileMergeCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={[
        'rounded-2xl border bg-white/90 p-4 shadow-sm transition',
        isDragging
          ? 'z-10 border-violet-400 shadow-lg'
          : 'border-slate-200/80 hover:border-slate-300/90',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          className="mt-1 flex h-9 w-9 shrink-0 cursor-grab items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing disabled:cursor-not-allowed"
          disabled={disabled}
          aria-label={`${item.file.name} 순서 변경`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-5 w-5" aria-hidden />
        </button>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
          <FileText className="h-5 w-5" aria-hidden />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-violet-700">
                {index + 1}번째
              </p>
              <p
                className="mt-0.5 truncate font-semibold text-slate-900"
                title={item.file.name}
              >
                {item.file.name}
              </p>
              <p className="mt-1 text-sm text-slate-600 tabular-nums">
                {formatBytes(item.file.size)}
                {item.loadingPages && (
                  <span className="ml-2 inline-flex items-center gap-1 text-violet-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                    페이지 확인 중
                  </span>
                )}
                {!item.loadingPages && item.pageCount !== null && (
                  <span className="ml-2 font-semibold text-slate-800">
                    · {item.pageCount}페이지
                  </span>
                )}
              </p>
              {item.error && (
                <p className="mt-1 text-sm text-red-600">{item.error}</p>
              )}
            </div>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRemove(item.id)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              aria-label={`${item.file.name} 제거`}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}