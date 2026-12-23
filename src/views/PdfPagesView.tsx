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
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import JSZip from 'jszip'
import {
  Download,
  Loader2,
  RotateCcw,
  RotateCw,
  Scissors,
  Trash2,
} from 'lucide-react'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { PageThumbnailCard } from '../components/pdf/PageThumbnailCard'
import { SplitBetweenPages } from '../components/pdf/SplitBetweenPages'
import { PdfDropZone } from '../components/PdfDropZone'
import { PrivacyNotice } from '../components/PrivacyNotice'
import { countPdfPages } from '../pdf/countPdfPages'
import { parsePageRanges } from '../pdf/parsePageRanges'
import { runBuildPdfJob } from '../pdf/runPdfJob'
import { splitPdfByMarkers, splitPdfByRanges } from '../pdf/splitPdf'
import { loadPdfForPreview, releasePdfPreview } from '../pdf/thumbnails/loadPdfForPreview'
import { clearThumbnailCacheForDocument } from '../pdf/thumbnails/thumbnailCache'
import {
  activePageItems,
  createPageItems,
  type PageItem,
  type PageRotation,
} from '../pdf/types'
import { useToast } from '../toast/useToast'
import { downloadBlob } from '../utils/download'

type SplitMode = 'markers' | 'ranges'

function nextRotation(r: PageRotation): PageRotation {
  if (r === 0) return 90
  if (r === 90) return 180
  if (r === 180) return 270
  return 0
}

function baseName(fileName: string): string {
  const lower = fileName.toLowerCase()
  if (lower.endsWith('.pdf')) return fileName.slice(0, -4)
  return fileName
}

export function PdfPagesView() {
  const toast = useToast()
  const [sourceFile, setSourceFile] = useState<File | null>(null)
  const [sourceBytes, setSourceBytes] = useState<Uint8Array | null>(null)
  const [documentId, setDocumentId] = useState<string | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [pageItems, setPageItems] = useState<PageItem[]>([])
  const [initialItems, setInitialItems] = useState<PageItem[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [splitAfter, setSplitAfter] = useState<Set<number>>(new Set())
  const [splitMode, setSplitMode] = useState<SplitMode>('markers')
  const [rangeInput, setRangeInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )

  const resetDocument = useCallback(async () => {
    if (documentId) {
      await releasePdfPreview(documentId)
      clearThumbnailCacheForDocument(documentId)
    }
    setSourceFile(null)
    setSourceBytes(null)
    setDocumentId(null)
    setPdfDoc(null)
    setPageItems([])
    setInitialItems([])
    setSelectedIds(new Set())
    setSplitAfter(new Set())
    setRangeInput('')
  }, [documentId])

  const loadFile = useCallback(
    async (file: File) => {
      setLoading(true)
      try {
        await resetDocument()
        const bytes = new Uint8Array(await file.arrayBuffer())
        const docId = crypto.randomUUID()
        const count = await countPdfPages(bytes)
        const items = createPageItems(count)
        const doc = await loadPdfForPreview(docId, bytes)
        setSourceFile(file)
        setSourceBytes(bytes)
        setDocumentId(docId)
        setPdfDoc(doc)
        setPageItems(items)
        setInitialItems(structuredClone(items))
        toast.success('PDF 불러옴', `${count}페이지`)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'PDF를 열 수 없습니다.'
        toast.error('열기 실패', message)
      } finally {
        setLoading(false)
      }
    },
    [resetDocument, toast],
  )

  useEffect(() => {
    return () => {
      if (documentId) {
        void releasePdfPreview(documentId)
        clearThumbnailCacheForDocument(documentId)
      }
    }
  }, [documentId])

  const visibleItems = useMemo(
    () => pageItems.filter((item) => !item.removed),
    [pageItems],
  )

  const activeList = useMemo(() => activePageItems(pageItems), [pageItems])

  const fileGroups = useMemo(() => {
    if (visibleItems.length === 0) return []
    const cuts = [...splitAfter]
      .filter((i) => i >= 0 && i < visibleItems.length - 1)
      .sort((a, b) => a - b)
    const groups: { items: PageItem[]; globalStart: number }[] = []
    let start = 0
    for (const cut of cuts) {
      groups.push({ items: visibleItems.slice(start, cut + 1), globalStart: start })
      start = cut + 1
    }
    groups.push({ items: visibleItems.slice(start), globalStart: start })
    return groups
  }, [visibleItems, splitAfter])

  const onDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setPageItems((prev) => {
      const visible = prev.filter((p) => !p.removed)
      const oldIndex = visible.findIndex((p) => p.id === active.id)
      const newIndex = visible.findIndex((p) => p.id === over.id)
      if (oldIndex < 0 || newIndex < 0) return prev
      const reorderedVisible = arrayMove(visible, oldIndex, newIndex)
      const removed = prev.filter((p) => p.removed)
      return [...reorderedVisible, ...removed]
    })
    setSplitAfter(new Set())
  }, [])

  const toggleSelect = useCallback((id: string, additive: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(additive ? prev : [])
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const rotateSelected = useCallback((direction: 'cw' | 'ccw') => {
    setPageItems((prev) =>
      prev.map((item) => {
        if (!selectedIds.has(item.id) || item.removed) return item
        if (direction === 'cw') {
          return { ...item, rotation: nextRotation(item.rotation) }
        }
        const ccwMap: Record<PageRotation, PageRotation> = {
          0: 270,
          270: 180,
          180: 90,
          90: 0,
        }
        return { ...item, rotation: ccwMap[item.rotation] }
      }),
    )
  }, [selectedIds])

  const removeSelected = useCallback(() => {
    if (selectedIds.size === 0) return
    setPageItems((prev) =>
      prev.map((item) =>
        selectedIds.has(item.id) ? { ...item, removed: true } : item,
      ),
    )
    setSelectedIds(new Set())
    setSplitAfter(new Set())
  }, [selectedIds])

  const rotateOne = useCallback((id: string) => {
    setPageItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, rotation: nextRotation(item.rotation) }
          : item,
      ),
    )
  }, [])

  const removeOne = useCallback((id: string) => {
    setPageItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, removed: true } : item)),
    )
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
    setSplitAfter(new Set())
  }, [])

  const selectAll = useCallback(() => {
    setSelectedIds(new Set(visibleItems.map((p) => p.id)))
  }, [visibleItems])

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set())
  }, [])

  const resetEdits = useCallback(() => {
    setPageItems(structuredClone(initialItems))
    setSelectedIds(new Set())
    setSplitAfter(new Set())
    toast.info('편집 초기화', '업로드 직후 상태로 되돌렸습니다')
  }, [initialItems, toast])

  const ensureReady = useCallback((): boolean => {
    if (!sourceBytes || activeList.length === 0) {
      toast.error('작업 불가', 'PDF를 열고 남은 페이지가 있어야 합니다')
      return false
    }
    return true
  }, [activeList.length, sourceBytes, toast])

  const downloadPdf = useCallback(
    async (bytes: Uint8Array, name: string) => {
      const blob = new Blob([new Uint8Array(bytes)], {
        type: 'application/pdf',
      })
      downloadBlob(blob, name)
    },
    [],
  )

  const handleDownloadEdited = useCallback(async () => {
    if (!ensureReady() || !sourceFile || !sourceBytes) return
    setBusy(true)
    setProgress(0)
    try {
      const bytes = await runBuildPdfJob(sourceBytes, pageItems, setProgress)
      await downloadPdf(bytes, `${baseName(sourceFile.name)}-edited.pdf`)
      toast.success('다운로드', `${activeList.length}페이지`)
    } catch (err) {
      toast.error(
        '저장 실패',
        err instanceof Error ? err.message : 'PDF 생성에 실패했습니다.',
      )
    } finally {
      setBusy(false)
      setProgress(0)
    }
  }, [
    activeList.length,
    downloadPdf,
    ensureReady,
    pageItems,
    sourceBytes,
    sourceFile,
    toast,
  ])

  const handleExtract = useCallback(async () => {
    if (!ensureReady() || !sourceFile || !sourceBytes) return
    const picked = activeList.filter((p) => selectedIds.has(p.id))
    if (picked.length === 0) {
      toast.error('선택 필요', '추출할 페이지를 선택하세요')
      return
    }
    setBusy(true)
    setProgress(0)
    try {
      const bytes = await runBuildPdfJob(sourceBytes, picked, setProgress)
      await downloadPdf(bytes, `${baseName(sourceFile.name)}-extract.pdf`)
      toast.success('추출 완료', `${picked.length}페이지`)
    } catch (err) {
      toast.error(
        '추출 실패',
        err instanceof Error ? err.message : 'PDF 생성에 실패했습니다.',
      )
    } finally {
      setBusy(false)
      setProgress(0)
    }
  }, [
    activeList,
    downloadPdf,
    ensureReady,
    selectedIds,
    sourceBytes,
    sourceFile,
    toast,
  ])

  const downloadZipParts = useCallback(
    async (parts: Uint8Array[], nameStem: string) => {
      const zip = new JSZip()
      parts.forEach((bytes, i) => {
        zip.file(`${nameStem}-part-${i + 1}.pdf`, bytes)
      })
      const blob = await zip.generateAsync({ type: 'blob' })
      downloadBlob(blob, `${nameStem}-split.zip`)
    },
    [],
  )

  const handleDownloadGroup = useCallback(
    async (groupItems: PageItem[], groupIndex: number) => {
      if (!ensureReady() || !sourceFile || !sourceBytes) return
      setBusy(true)
      setProgress(0)
      try {
        const bytes = await runBuildPdfJob(
          sourceBytes,
          groupItems,
          setProgress,
        )
        const stem = baseName(sourceFile.name)
        const partLabel = String(groupIndex + 1).padStart(2, '0')
        await downloadPdf(bytes, `${stem}-${partLabel}.pdf`)
        toast.success(
          `파일 ${groupIndex + 1} 다운로드`,
          `${groupItems.length}페이지`,
        )
      } catch (err) {
        toast.error(
          '다운로드 실패',
          err instanceof Error ? err.message : 'PDF 생성에 실패했습니다.',
        )
      } finally {
        setBusy(false)
        setProgress(0)
      }
    },
    [downloadPdf, ensureReady, sourceBytes, sourceFile, toast],
  )

  const handleSplitMarkersZip = useCallback(async () => {
    if (!ensureReady() || !sourceFile || !sourceBytes) return
    if (splitAfter.size === 0) {
      toast.error('분리선 없음', '페이지 사이 「여기서 분리」를 켜 주세요')
      return
    }
    setBusy(true)
    try {
      const parts = await splitPdfByMarkers(
        sourceBytes,
        pageItems,
        [...splitAfter],
      )
      await downloadZipParts(parts, baseName(sourceFile.name))
      toast.success('ZIP 다운로드', `나뉜 ${parts.length}개 PDF`)
    } catch (err) {
      toast.error(
        '나누기 실패',
        err instanceof Error ? err.message : '분할에 실패했습니다.',
      )
    } finally {
      setBusy(false)
    }
  }, [
    downloadZipParts,
    ensureReady,
    pageItems,
    sourceBytes,
    sourceFile,
    splitAfter,
    toast,
  ])

  const handleSplitRanges = useCallback(async () => {
    if (!ensureReady() || !sourceFile || !sourceBytes) return
    const parsed = parsePageRanges(rangeInput, activeList.length)
    if (!parsed.ok) {
      toast.error('범위 오류', parsed.error)
      return
    }
    setBusy(true)
    try {
      const parts = await splitPdfByRanges(
        sourceBytes,
        pageItems,
        parsed.ranges,
      )
      if (parts.length === 0) {
        toast.error('결과 없음', '유효한 구간이 없습니다')
        return
      }
      await downloadZipParts(parts, baseName(sourceFile.name))
      toast.success('나누기 완료', `${parts.length}개 파일`)
    } catch (err) {
      toast.error(
        '나누기 실패',
        err instanceof Error ? err.message : '분할에 실패했습니다.',
      )
    } finally {
      setBusy(false)
    }
  }, [
    activeList.length,
    downloadZipParts,
    ensureReady,
    pageItems,
    rangeInput,
    sourceBytes,
    sourceFile,
    toast,
  ])

  const toggleSplitAfter = useCallback((position: number) => {
    setSplitAfter((prev) => {
      const next = new Set(prev)
      if (next.has(position)) next.delete(position)
      else next.add(position)
      return next
    })
  }, [])

  const hasSplitMarkers = splitAfter.size > 0

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-5 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="space-y-4">
            <div>
              <h2 className="section-label">PDF 편집</h2>
              <p className="mt-1 text-sm text-slate-600">
                나누기·추출·회전·삭제·순서 변경을 썸네일 한 화면에서 처리합니다.
              </p>
            </div>
            <PdfDropZone
              multiple={false}
              onFiles={(files) => void loadFile(files[0])}
              disabled={loading || busy}
              hint="한 번에 PDF 1개만 편집합니다."
            />
            <PrivacyNotice />
            <p className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
              폼·주석이 많은 PDF는 일부 요소가 단순화될 수 있습니다. 일반
              문서·스캔 PDF에 최적입니다.
            </p>
          </div>

          <div className="space-y-4">
            {sourceFile && (
              <div className="rounded-xl border border-slate-200 bg-white/80 px-4 py-3">
                <p className="truncate font-semibold text-slate-900">
                  {sourceFile.name}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  표시 {visibleItems.length}페이지
                  {loading && ' · 불러오는 중…'}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <ToolbarButton
                label="전체 선택"
                onClick={selectAll}
                disabled={!sourceFile || busy}
              />
              <ToolbarButton
                label="선택 해제"
                onClick={clearSelection}
                disabled={!sourceFile || busy}
              />
              <ToolbarButton
                icon={RotateCw}
                label="시계 회전"
                onClick={() => rotateSelected('cw')}
                disabled={selectedIds.size === 0 || busy}
              />
              <ToolbarButton
                icon={RotateCcw}
                label="반시계 회전"
                onClick={() => rotateSelected('ccw')}
                disabled={selectedIds.size === 0 || busy}
              />
              <ToolbarButton
                icon={Trash2}
                label="삭제"
                onClick={removeSelected}
                disabled={selectedIds.size === 0 || busy}
              />
              <ToolbarButton
                icon={Scissors}
                label="선택 추출"
                onClick={() => void handleExtract()}
                disabled={selectedIds.size === 0 || busy}
              />
              <ToolbarButton
                label="초기화"
                onClick={resetEdits}
                disabled={!sourceFile || busy}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <span className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                나누기
              </span>
              <button
                type="button"
                className={tabClass(splitMode === 'markers')}
                onClick={() => setSplitMode('markers')}
                disabled={busy}
              >
                분리선
              </button>
              <button
                type="button"
                className={tabClass(splitMode === 'ranges')}
                onClick={() => setSplitMode('ranges')}
                disabled={busy}
              >
                범위 입력
              </button>
              {splitMode === 'markers' ? (
                <button
                  type="button"
                  disabled={!sourceFile || busy || !hasSplitMarkers}
                  onClick={() => void handleSplitMarkersZip()}
                  className="ml-auto rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  title={
                    hasSplitMarkers
                      ? '나뉜 PDF를 ZIP으로 받기'
                      : '먼저 분리 위치를 표시하세요'
                  }
                >
                  ZIP으로 받기
                </button>
              ) : (
                <>
                  <input
                    type="text"
                    value={rangeInput}
                    onChange={(e) => setRangeInput(e.target.value)}
                    placeholder="예: 1-3, 4-10"
                    disabled={!sourceFile || busy}
                    className="min-w-[10rem] flex-1 rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    disabled={!sourceFile || busy}
                    onClick={() => void handleSplitRanges()}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    범위로 ZIP
                  </button>
                </>
              )}
            </div>

            {hasSplitMarkers && splitMode === 'markers' ? (
              <div className="space-y-3 rounded-2xl border border-amber-200/90 bg-amber-50/50 p-4">
                <p className="text-sm font-semibold text-amber-950">
                  분리된 PDF 받기 ({fileGroups.length}개)
                </p>
                <p className="text-xs leading-relaxed text-amber-900/80">
                  각 묶음을 따로 받거나, ZIP으로 한 번에 받을 수 있습니다.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {fileGroups.map((group, groupIndex) => (
                    <button
                      key={`dl-${group.globalStart}`}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleDownloadGroup(group.items, groupIndex)
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300/80 bg-white px-3 py-2.5 text-sm font-semibold text-amber-950 shadow-sm hover:bg-amber-50 disabled:opacity-50"
                    >
                      <Download className="h-4 w-4 shrink-0" aria-hidden />
                      파일 {groupIndex + 1}
                      <span className="font-medium text-amber-800/80">
                        ({group.items.length}p)
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSplitMarkersZip()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-amber-700 disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Download className="h-4 w-4" aria-hidden />
                  )}
                  {busy
                    ? `생성 중 ${progress}%`
                    : `ZIP으로 ${fileGroups.length}개 한 번에 받기`}
                </button>
                <button
                  type="button"
                  disabled={busy || activeList.length === 0}
                  onClick={() => void handleDownloadEdited()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  전체를 하나의 PDF로 받기 (편집 반영)
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!sourceFile || busy || activeList.length === 0}
                onClick={() => void handleDownloadEdited()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Download className="h-4 w-4" aria-hidden />
                )}
                {busy
                  ? `PDF 생성 중 ${progress}%`
                  : '편집 반영 후 PDF 다운로드'}
              </button>
            )}
          </div>
        </div>
      </section>

      {sourceFile && visibleItems.length > 0 && (
        <section className="pb-8">
          {splitMode === 'markers' && (
            <p className="mb-4 rounded-xl border border-amber-200/90 bg-amber-50/80 px-4 py-3 text-sm text-amber-950">
              {splitAfter.size > 0 ? (
                <>
                  <strong className="font-semibold">
                    {fileGroups.length}개의 PDF
                  </strong>
                  로 나뉩니다. 아래{' '}
                  <strong className="font-semibold">「이 파일만 받기」</strong>
                  또는 오른쪽 패널에서 파일별로 다운로드하세요.
                </>
              ) : (
                <>
                  페이지 <strong className="font-semibold">사이 세로 칸</strong>
                  을 눌러 나눌 위치를 표시하세요. (예: 4와 5 사이)
                </>
              )}
            </p>
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext
              items={visibleItems.map((p) => p.id)}
              strategy={rectSortingStrategy}
            >
              {splitMode === 'markers' ? (
                <div className="space-y-6">
                  {fileGroups.map((group, groupIndex) => (
                    <Fragment key={`${group.globalStart}-${group.items.length}`}>
                      {groupIndex > 0 && (
                        <div
                          className="flex items-center gap-3 py-1"
                          role="presentation"
                        >
                          <div
                            className="h-1 flex-1 rounded-full bg-amber-400"
                            aria-hidden
                          />
                          <span className="shrink-0 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
                            {group.globalStart}페이지 다음에서 파일 분리
                          </span>
                          <div
                            className="h-1 flex-1 rounded-full bg-amber-400"
                            aria-hidden
                          />
                        </div>
                      )}

                      <div
                        className={[
                          'rounded-2xl border-2 p-3 sm:p-4',
                          fileGroups.length > 1
                            ? 'border-slate-200 bg-white/90 shadow-sm'
                            : 'border-transparent bg-transparent p-0',
                        ].join(' ')}
                      >
                        {fileGroups.length > 1 && (
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-900">
                                PDF 파일 {groupIndex + 1}
                              </span>
                              <span className="text-slate-600">
                                {group.items.length}페이지
                              </span>
                            </p>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void handleDownloadGroup(
                                  group.items,
                                  groupIndex,
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-amber-700 disabled:opacity-50"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden />
                              이 파일만 받기
                            </button>
                          </div>
                        )}

                        <div className="flex flex-wrap items-start gap-y-2">
                          {group.items.map((item, indexInGroup) => {
                            const globalIndex = group.globalStart + indexInGroup
                            const displayIndex = globalIndex + 1
                            return (
                              <Fragment key={item.id}>
                                <div className="w-[calc(50%-0.5rem)] max-w-[10rem] sm:w-36 md:w-40">
                                  <PageThumbnailCard
                                    item={item}
                                    displayIndex={displayIndex}
                                    documentId={documentId ?? ''}
                                    pdfDoc={pdfDoc}
                                    selected={selectedIds.has(item.id)}
                                    onSelect={toggleSelect}
                                    onRotate={rotateOne}
                                    onRemove={removeOne}
                                    disabled={busy}
                                  />
                                </div>
                                {indexInGroup < group.items.length - 1 && (
                                  <SplitBetweenPages
                                    active={splitAfter.has(globalIndex)}
                                    afterPageNumber={displayIndex}
                                    onToggle={() =>
                                      toggleSplitAfter(globalIndex)
                                    }
                                    disabled={busy}
                                  />
                                )}
                              </Fragment>
                            )
                          })}
                        </div>

                        {groupIndex < fileGroups.length - 1 && (
                          <div className="mt-3 flex w-full justify-center border-t border-dashed border-amber-300/80 pt-3">
                            <SplitBetweenPages
                              active
                              afterPageNumber={
                                group.globalStart + group.items.length
                              }
                              onToggle={() =>
                                toggleSplitAfter(
                                  group.globalStart + group.items.length - 1,
                                )
                              }
                              disabled={busy}
                            />
                          </div>
                        )}
                      </div>
                    </Fragment>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {visibleItems.map((item, index) => (
                    <PageThumbnailCard
                      key={item.id}
                      item={item}
                      displayIndex={index + 1}
                      documentId={documentId ?? ''}
                      pdfDoc={pdfDoc}
                      selected={selectedIds.has(item.id)}
                      onSelect={toggleSelect}
                      onRotate={rotateOne}
                      onRemove={removeOne}
                      disabled={busy}
                    />
                  ))}
                </div>
              )}
            </SortableContext>
          </DndContext>
        </section>
      )}
    </div>
  )
}

function tabClass(active: boolean): string {
  return [
    'rounded-lg px-2.5 py-1 text-xs font-semibold',
    active ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600',
  ].join(' ')
}

function ToolbarButton({
  label,
  onClick,
  disabled,
  icon: Icon,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  icon?: typeof RotateCw
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      {Icon && <Icon className="h-3.5 w-3.5" aria-hidden />}
      {label}
    </button>
  )
}
