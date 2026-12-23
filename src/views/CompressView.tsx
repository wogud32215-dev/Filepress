import JSZip from 'jszip'
import { useCallback, useMemo, useState } from 'react'
import { ActionBar } from '../components/ActionBar'
import { AdvancedSettingsPanel } from '../components/AdvancedSettingsPanel'
import { DropZone } from '../components/DropZone'
import { EmptyQueue } from '../components/EmptyQueue'
import { FileCard } from '../components/FileCard'
import { PresetSelector } from '../components/PresetSelector'
import { PrivacyNotice } from '../components/PrivacyNotice'
import { SavingsSummaryBanner } from '../components/SavingsSummaryBanner'
import { compressFile } from '../compressors/compressFile'
import {
  HWP_LEGACY_MESSAGE,
  isCompressibleFile,
  queueStateForFile,
} from '../compressors/fileTypes'
import {
  COMPRESSION_PRESETS,
  DEFAULT_PRESET_ID,
  getPresetById,
  type ImagePresetOptions,
  type PresetId,
} from '../compressors/presets'
import type { QueueFile } from '../types/queue'
import { useToast } from '../toast/useToast'
import { downloadBlob } from '../utils/download'
import { formatReductionPercent } from '../utils/format'

type CompressOutcome = 'done' | 'optimized' | 'error' | 'skipped'

function createId(): string {
  return crypto.randomUUID()
}

function filesFromInput(files: FileList | File[]): File[] {
  return Array.from(files)
}

export function CompressView() {
  const [presetId, setPresetId] = useState<PresetId>(DEFAULT_PRESET_ID)
  const [advancedOverrides, setAdvancedOverrides] = useState<
    Partial<ImagePresetOptions>
  >({})
  const [queue, setQueue] = useState<QueueFile[]>([])
  const [isCompressing, setIsCompressing] = useState(false)

  const toast = useToast()
  const preset = useMemo(() => getPresetById(presetId), [presetId])

  const presetOptions = useMemo<ImagePresetOptions>(
    () => ({
      ...preset.options,
      ...advancedOverrides,
    }),
    [preset.options, advancedOverrides],
  )

  const updateItem = useCallback((id: string, patch: Partial<QueueFile>) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )
  }, [])

  const addFiles = useCallback(
    (files: FileList | File[]) => {
      const next: QueueFile[] = filesFromInput(files).map((file) => {
        const queueState = queueStateForFile(file)
        return {
          id: createId(),
          file,
          status: queueState.status,
          progress: 0,
          originalSize: file.size,
          errorMessage: queueState.errorMessage,
        }
      })
      setQueue((prev) => [...prev, ...next])

      const added = next.filter((item) => item.status === 'pending').length
      const rejected = next.length - added
      if (added > 0) {
        toast.success(
          `${added}개 파일 추가`,
          rejected > 0
            ? `${rejected}개는 지원하지 않거나 바로 오류 처리됨`
            : '「전체 압축 시작」을 눌러 처리하세요',
        )
      } else if (rejected > 0) {
        toast.error('추가할 수 있는 파일이 없습니다', next[0]?.errorMessage)
      }
    },
    [toast],
  )

  const compressOne = useCallback(
    async (item: QueueFile): Promise<CompressOutcome> => {
      if (item.status === 'error') {
        if (item.errorMessage === HWP_LEGACY_MESSAGE) return 'skipped'
        if (!isCompressibleFile(item.file)) return 'skipped'
      }

      updateItem(item.id, {
        status: 'compressing',
        progress: 0,
        errorMessage: undefined,
      })

      try {
        const result = await compressFile(
          item.file,
          presetOptions,
          (progress) => updateItem(item.id, { progress }),
        )

        const reductionPercent = result.alreadyOptimized
          ? 0
          : formatReductionPercent(result.originalSize, result.compressedSize)

        updateItem(item.id, {
          status: 'done',
          progress: 100,
          compressedSize: result.compressedSize,
          reductionPercent,
          alreadyOptimized: result.alreadyOptimized,
          resultBlob: result.blob,
        })
        return result.alreadyOptimized ? 'optimized' : 'done'
      } catch (err) {
        const message =
          err instanceof Error ? err.message : '압축 중 오류가 발생했습니다.'
        updateItem(item.id, {
          status: 'error',
          progress: 0,
          errorMessage: message,
        })
        return 'error'
      }
    },
    [presetOptions, updateItem],
  )

  const handleCompressAll = useCallback(async () => {
    const targets = queue.filter((item) => item.status === 'pending')
    if (targets.length === 0) return

    setIsCompressing(true)
    try {
      const outcomes = await Promise.all(
        targets.map((item) => compressOne(item)),
      )
      const reduced = outcomes.filter((o) => o === 'done').length
      const optimized = outcomes.filter((o) => o === 'optimized').length
      const errors = outcomes.filter((o) => o === 'error').length

      if (errors > 0) {
        toast.error(
          '일부 파일 압축 실패',
          `성공 ${reduced + optimized}개 · 오류 ${errors}개`,
        )
      } else if (reduced === 0 && optimized > 0) {
        toast.info(
          '압축 완료',
          `${optimized}개 파일은 이미 최적화된 상태입니다`,
        )
      } else {
        toast.success(
          '압축 완료',
          [
            reduced > 0 ? `용량 감소 ${reduced}개` : null,
            optimized > 0 ? `이미 최적화 ${optimized}개` : null,
          ]
            .filter(Boolean)
            .join(' · ') || '처리가 끝났습니다',
        )
      }
    } finally {
      setIsCompressing(false)
    }
  }, [compressOne, queue, toast])

  const handleDownloadZip = useCallback(async () => {
    const done = queue.filter(
      (item) => item.status === 'done' && item.resultBlob,
    )
    if (done.length === 0) return

    const zip = new JSZip()
    for (const item of done) {
      if (item.resultBlob) {
        zip.file(item.file.name, item.resultBlob)
      }
    }
    const blob = await zip.generateAsync({ type: 'blob' })
    downloadBlob(blob, `file-editor-${new Date().toISOString().slice(0, 10)}.zip`)
    toast.success(
      'ZIP 다운로드',
      `완료된 ${done.length}개 파일을 묶었습니다`,
    )
  }, [queue, toast])

  const handleClear = useCallback(() => {
    if (isCompressing) return
    const count = queue.length
    setQueue([])
    if (count > 0) {
      toast.info('목록 비움', `${count}개 항목을 제거했습니다`)
    }
  }, [isCompressing, queue.length, toast])

  const pendingCount = queue.filter((item) => item.status === 'pending').length
  const doneCount = queue.filter((item) => item.status === 'done').length
  const hasPdfInQueue = queue.some((item) =>
    item.file.name.toLowerCase().endsWith('.pdf'),
  )

  const savingsTotals = useMemo(() => {
    let totalOriginal = 0
    let totalCompressed = 0
    let counted = 0
    for (const item of queue) {
      if (item.status !== 'done' || item.compressedSize === undefined) continue
      totalOriginal += item.originalSize
      totalCompressed += item.compressedSize
      counted += 1
    }
    return { totalOriginal, totalCompressed, counted }
  }, [queue])

  return (
  <>
        <section className="glass-panel rounded-3xl p-5 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-10">
            <div className="order-2 space-y-6 lg:order-1">
              <div>
                <h2 className="section-label">압축 강도</h2>
                <p className="mt-1 text-sm text-slate-600">
                  용도에 맞게 선택하세요. 압축 후에도 프리셋을 바꿔 다시 실행할
                  수 있습니다.
                </p>
                <div className="mt-4 space-y-3">
                  <PresetSelector
                    presets={COMPRESSION_PRESETS}
                    selectedId={presetId}
                    onSelect={(id) => {
                      setPresetId(id)
                      setAdvancedOverrides({})
                    }}
                    disabled={isCompressing}
                  />
                  <AdvancedSettingsPanel
                    baseOptions={preset.options}
                    overrides={advancedOverrides}
                    onChange={(patch) =>
                      setAdvancedOverrides((prev) => ({ ...prev, ...patch }))
                    }
                    onReset={() => setAdvancedOverrides({})}
                    disabled={isCompressing}
                  />
                </div>
              </div>

              <div>
                <h2 className="section-label">작업</h2>
                <div className="mt-4">
                  <ActionBar
                    onCompressAll={handleCompressAll}
                    onDownloadZip={() => void handleDownloadZip()}
                    onClear={handleClear}
                    compressDisabled={isCompressing || pendingCount === 0}
                    zipDisabled={doneCount === 0 || isCompressing}
                    clearDisabled={queue.length === 0 || isCompressing}
                    isCompressing={isCompressing}
                  />
                </div>
              </div>

              <PrivacyNotice />
            </div>

            <div className="order-1 lg:order-2">
              <h2 className="section-label">파일 추가</h2>
              <div className="mt-4">
                <DropZone onFiles={addFiles} disabled={isCompressing} />
              </div>
              {hasPdfInQueue && (
                <p className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-sm leading-relaxed text-amber-950">
                  PDF는 텍스트와 벡터를 유지하고, 내부 이미지만 최적화합니다.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="pb-[max(5rem,env(safe-area-inset-bottom))] sm:pb-0">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                파일 목록
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {queue.length === 0
                  ? '추가된 파일이 여기에 표시됩니다'
                  : `${queue.length}개 중 ${doneCount}개 완료`}
              </p>
            </div>
          </div>

          <SavingsSummaryBanner
            totalOriginal={savingsTotals.totalOriginal}
            totalCompressed={savingsTotals.totalCompressed}
            doneCount={savingsTotals.counted}
          />

          {queue.length === 0 ? (
            <EmptyQueue />
          ) : (
            <ul className="space-y-3">
              {queue.map((item) => (
                <li key={item.id}>
                  <FileCard item={item} />
                </li>
              ))}
            </ul>
          )}
        </section>
  </>
  )
}