import type { ImagePresetOptions } from './presets'
import { compressPdfBytesChunked } from './pdf/pdfCompressCore'
import PdfCompressWorker from './pdf/pdfCompress.worker?worker'

export interface CompressPdfOptions {
  file: File
  preset: ImagePresetOptions
  onProgress?: (percent: number) => void
}

export interface CompressPdfResult {
  blob: Blob
  alreadyOptimized: boolean
  originalSize: number
  compressedSize: number
}

let pdfWorker: Worker | null = null
let jobCounter = 0

function getPdfWorker(): Worker {
  if (!pdfWorker) {
    pdfWorker = new PdfCompressWorker()
  }
  return pdfWorker
}

function compressPdfInWorker(
  pdfBytes: Uint8Array,
  preset: ImagePresetOptions,
  onProgress?: (percent: number) => void,
): Promise<CompressPdfResult> {
  return new Promise((resolve, reject) => {
    const worker = getPdfWorker()
    const jobId = `pdf-${++jobCounter}`
    const inputCopy = pdfBytes.slice()

    const onMessage = (event: MessageEvent) => {
      const data = event.data as {
        jobId: string
        type: string
        progress?: number
        message?: string
        alreadyOptimized?: boolean
        originalSize?: number
        compressedSize?: number
        pdfBytes?: Uint8Array
      }

      if (data.jobId !== jobId) return

      if (data.type === 'progress' && data.progress !== undefined) {
        onProgress?.(data.progress)
        return
      }

      if (data.type === 'error') {
        worker.removeEventListener('message', onMessage)
        reject(new Error(data.message ?? 'PDF 압축에 실패했습니다.'))
        return
      }

      if (data.type === 'done' && data.pdfBytes) {
        worker.removeEventListener('message', onMessage)
        resolve({
          blob: new Blob([new Uint8Array(data.pdfBytes)], {
            type: 'application/pdf',
          }),
          alreadyOptimized: data.alreadyOptimized ?? true,
          originalSize: data.originalSize ?? pdfBytes.byteLength,
          compressedSize: data.compressedSize ?? pdfBytes.byteLength,
        })
      }
    }

    worker.addEventListener('message', onMessage)
    worker.postMessage({ jobId, pdfBytes: inputCopy, preset }, [inputCopy.buffer])
  })
}

export async function compressPdfDocument(
  options: CompressPdfOptions,
): Promise<CompressPdfResult> {
  const { file, preset, onProgress } = options
  const originalSize = file.size
  const pdfBytes = new Uint8Array(await file.arrayBuffer())

  try {
    if (typeof Worker !== 'undefined') {
      return await compressPdfInWorker(pdfBytes, preset, onProgress)
    }
  } catch {
    // fall through to main-thread chunked processing
  }

  const result = await compressPdfBytesChunked(
    pdfBytes.slice(),
    preset,
    onProgress,
  )

  if (result.alreadyOptimized) {
    return {
      blob: file,
      alreadyOptimized: true,
      originalSize,
      compressedSize: originalSize,
    }
  }

  return {
    blob: new Blob([new Uint8Array(result.bytes)], {
      type: 'application/pdf',
    }),
    alreadyOptimized: false,
    originalSize: result.originalSize,
    compressedSize: result.compressedSize,
  }
}