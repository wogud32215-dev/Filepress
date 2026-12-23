import type { PageItem } from './types'
import PdfOperationsWorker from './pdfOperations.worker?worker'

let worker: Worker | null = null
let jobCounter = 0

function getWorker(): Worker {
  if (!worker) {
    worker = new PdfOperationsWorker()
  }
  return worker
}

export function runMergePdfJob(
  files: Uint8Array[],
  onProgress?: (progress: number) => void,
): Promise<Uint8Array> {
  return runJob({ type: 'merge', files }, onProgress)
}

export function runBuildPdfJob(
  sourceBytes: Uint8Array,
  items: PageItem[],
  onProgress?: (progress: number) => void,
): Promise<Uint8Array> {
  return runJob({ type: 'build', sourceBytes, items }, onProgress)
}

type JobPayload =
  | { type: 'merge'; files: Uint8Array[] }
  | { type: 'build'; sourceBytes: Uint8Array; items: PageItem[] }

function runJob(
  payload: JobPayload,
  onProgress?: (progress: number) => void,
): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const w = getWorker()
    const jobId = `pdf-op-${++jobCounter}`

    const transfers: Transferable[] = []
    let message: Record<string, unknown>

    if (payload.type === 'merge') {
      const files = payload.files.map((f) => f.slice())
      for (const f of files) {
        transfers.push(f.buffer)
      }
      message = { jobId, type: 'merge', files }
    } else {
      const sourceBytes = payload.sourceBytes.slice()
      transfers.push(sourceBytes.buffer)
      message = {
        jobId,
        type: 'build',
        sourceBytes,
        items: payload.items,
      }
    }

    const onMessage = (event: MessageEvent) => {
      const data = event.data as {
        jobId: string
        type: string
        progress?: number
        pdfBytes?: Uint8Array
        message?: string
      }
      if (data.jobId !== jobId) return

      if (data.type === 'progress' && data.progress !== undefined) {
        onProgress?.(data.progress)
        return
      }

      w.removeEventListener('message', onMessage)

      if (data.type === 'error') {
        reject(new Error(data.message ?? 'PDF 처리에 실패했습니다.'))
        return
      }
      if (data.type === 'done' && data.pdfBytes) {
        resolve(data.pdfBytes)
        return
      }
      reject(new Error('알 수 없는 응답입니다.'))
    }

    w.addEventListener('message', onMessage)
    w.postMessage(message, transfers)
  })
}