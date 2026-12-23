import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { Download, Loader2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { PdfDropZone } from '../components/PdfDropZone'
import { PrivacyNotice } from '../components/PrivacyNotice'
import {
  SortableFileMergeCard,
  type MergeFileEntry,
} from '../components/pdf/SortableFileMergeCard'
import { countPdfPagesFromFile } from '../pdf/countPdfPages'
import { runMergePdfJob } from '../pdf/runPdfJob'
import { useToast } from '../toast/useToast'
import { downloadBlob } from '../utils/download'

function createId(): string {
  return crypto.randomUUID()
}

export function PdfMergeView() {
  const [files, setFiles] = useState<MergeFileEntry[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const toast = useToast()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const loadPageCount = useCallback(
    async (id: string, file: File) => {
      try {
        const pageCount = await countPdfPagesFromFile(file)
        setFiles((prev) =>
          prev.map((entry) =>
            entry.id === id
              ? { ...entry, pageCount, loadingPages: false, error: undefined }
              : entry,
          ),
        )
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'PDF를 열 수 없습니다.'
        setFiles((prev) =>
          prev.map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  pageCount: null,
                  loadingPages: false,
                  error: message,
                }
              : entry,
          ),
        )
      }
    },
    [],
  )

  const addPdfFiles = useCallback(
    (incoming: File[]) => {
      const next: MergeFileEntry[] = incoming.map((file) => ({
        id: createId(),
        file,
        pageCount: null,
        loadingPages: true,
      }))
      setFiles((prev) => [...prev, ...next])
      for (const entry of next) {
        void loadPageCount(entry.id, entry.file)
      }
      toast.success(`${incoming.length}개 PDF 추가`, '순서를 드래그로 바꿀 수 있습니다')
    },
    [loadPageCount, toast],
  )

  const onDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setFiles((prev) => {
      const oldIndex = prev.findIndex((f) => f.id === active.id)
      const newIndex = prev.findIndex((f) => f.id === over.id)
      if (oldIndex < 0 || newIndex < 0) return prev
      return arrayMove(prev, oldIndex, newIndex)
    })
  }, [])

  const totalPages = useMemo(
    () =>
      files.reduce(
        (sum, f) => sum + (f.pageCount !== null && !f.error ? f.pageCount : 0),
        0,
      ),
    [files],
  )

  const canMerge =
    files.length >= 2 &&
    !busy &&
    files.every((f) => !f.loadingPages && !f.error && f.pageCount !== null)

  const handleMerge = useCallback(async () => {
    if (!canMerge) return
    setBusy(true)
    setProgress(0)
    try {
      const buffers = await Promise.all(
        files.map(async (f) => new Uint8Array(await f.file.arrayBuffer())),
      )
      const result = await runMergePdfJob(buffers, setProgress)
      const blob = new Blob([new Uint8Array(result)], {
        type: 'application/pdf',
      })
      downloadBlob(blob, 'merged.pdf')
      toast.success('합치기 완료', `총 ${totalPages}페이지`)
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'PDF 합치기에 실패했습니다.'
      toast.error('합치기 실패', message)
    } finally {
      setBusy(false)
      setProgress(0)
    }
  }, [canMerge, files, toast, totalPages])

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }, [])

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-5 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <div>
              <h2 className="section-label">PDF 합치기</h2>
              <p className="mt-1 text-sm text-slate-600">
                여러 PDF를 순서대로 이어 하나의 파일로 만듭니다. 카드를
                드래그해 순서를 바꿀 수 있습니다.
              </p>
            </div>
            <PdfDropZone
              onFiles={addPdfFiles}
              disabled={busy}
              hint="여러 PDF를 한 번에 올릴 수 있습니다."
            />
            <PrivacyNotice />
            <p className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
              암호가 걸린 PDF는 열 수 없을 수 있습니다. 일반 문서·스캔 PDF에
              가장 잘 맞습니다.
            </p>
          </div>

          <div>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="section-label">파일 순서</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {files.length === 0
                    ? '추가된 PDF가 여기에 표시됩니다'
                    : `${files.length}개 · 합계 ${totalPages || '—'}페이지`}
                </p>
              </div>
              <button
                type="button"
                disabled={!canMerge}
                onClick={() => void handleMerge()}
                className={[
                  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition',
                  canMerge
                    ? 'bg-violet-700 text-white shadow-sm hover:bg-violet-800'
                    : 'cursor-not-allowed bg-slate-100 text-slate-400',
                ].join(' ')}
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Download className="h-4 w-4" aria-hidden />
                )}
                {busy ? `합치는 중 ${progress}%` : '합쳐서 다운로드'}
              </button>
            </div>

            {files.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/50 px-6 py-12 text-center text-sm text-slate-500">
                왼쪽에서 PDF를 추가하세요. 2개 이상이면 합칠 수 있습니다.
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={onDragEnd}
              >
                <SortableContext
                  items={files.map((f) => f.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <ul className="space-y-3">
                    {files.map((item, index) => (
                      <li key={item.id}>
                        <SortableFileMergeCard
                          item={item}
                          index={index}
                          onRemove={removeFile}
                          disabled={busy}
                        />
                      </li>
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}