import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical, Loader2, RotateCw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PageItem } from '../../pdf/types'
import { renderPageThumbnail } from '../../pdf/thumbnails/renderPageThumbnail'

interface PageThumbnailCardProps {
  item: PageItem
  displayIndex: number
  documentId: string
  pdfDoc: PDFDocumentProxy | null
  selected: boolean
  onSelect: (id: string, additive: boolean) => void
  onRotate: (id: string) => void
  onRemove: (id: string) => void
  disabled?: boolean
}

export function PageThumbnailCard({
  item,
  displayIndex,
  documentId,
  pdfDoc,
  selected,
  onSelect,
  onRotate,
  onRemove,
  disabled,
}: PageThumbnailCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled })

  const rootRef = useRef<HTMLDivElement | null>(null)
  const loadStarted = useRef(false)
  const [thumbUrl, setThumbUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  useEffect(() => {
    const el = rootRef.current
    if (!el || !pdfDoc) return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry?.isIntersecting || thumbUrl || loadStarted.current) return
        loadStarted.current = true
        setLoading(true)
        void renderPageThumbnail(documentId, pdfDoc, item.sourceIndex)
          .then(setThumbUrl)
          .catch(() => setThumbUrl(null))
          .finally(() => setLoading(false))
      },
      { rootMargin: '120px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [documentId, item.sourceIndex, pdfDoc, thumbUrl])

  const setRefs = (node: HTMLDivElement | null) => {
    setNodeRef(node)
    rootRef.current = node
  }

  return (
    <div
      ref={setRefs}
      style={style}
      className={[
        'group relative flex flex-col',
        isDragging ? 'z-20 opacity-90' : '',
      ].join(' ')}
    >
      <div
        className={[
          'relative overflow-hidden rounded-xl border-2 bg-white shadow-sm transition',
          selected
            ? 'border-violet-500 ring-2 ring-violet-200'
            : 'border-slate-200 hover:border-slate-300',
        ].join(' ')}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={(e) => onSelect(item.id, e.shiftKey || e.metaKey || e.ctrlKey)}
          className="block w-full text-left"
          aria-pressed={selected}
          aria-label={`${displayIndex}페이지 선택`}
        >
          <div className="relative flex aspect-[3/4] items-center justify-center bg-slate-100">
            {thumbUrl ? (
              <img
                src={thumbUrl}
                alt=""
                className="max-h-full max-w-full object-contain transition"
                style={{ transform: `rotate(${item.rotation}deg)` }}
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-500">
                {loading ? (
                  <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
                ) : (
                  <span className="text-xs">미리보기</span>
                )}
              </div>
            )}
            <span className="absolute top-1.5 left-1.5 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {displayIndex}
            </span>
          </div>
        </button>

        <div className="flex items-center justify-between gap-1 border-t border-slate-100 bg-white p-1">
          <button
            type="button"
            disabled={disabled}
            className="flex h-8 w-8 cursor-grab items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 active:cursor-grabbing"
            aria-label={`${displayIndex}페이지 순서 변경`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRotate(item.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-violet-50 hover:text-violet-700"
            aria-label={`${displayIndex}페이지 90도 회전`}
          >
            <RotateCw className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(item.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
            aria-label={`${displayIndex}페이지 삭제`}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}