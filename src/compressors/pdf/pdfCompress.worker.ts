import { compressPdfBytesChunked } from './pdfCompressCore'
import type { ImagePresetOptions } from '../presets'

interface WorkerRequest {
  jobId: string
  pdfBytes: Uint8Array
  preset: ImagePresetOptions
}

type WorkerResponse =
  | { jobId: string; type: 'progress'; progress: number }
  | {
      jobId: string
      type: 'done'
      alreadyOptimized: boolean
      originalSize: number
      compressedSize: number
      pdfBytes: Uint8Array
    }
  | { jobId: string; type: 'error'; message: string }

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { jobId, pdfBytes, preset } = event.data

  try {
    const result = await compressPdfBytesChunked(pdfBytes, preset, (progress) => {
      const msg: WorkerResponse = { jobId, type: 'progress', progress }
      self.postMessage(msg)
    })

    const response: WorkerResponse = {
      jobId,
      type: 'done',
      alreadyOptimized: result.alreadyOptimized,
      originalSize: result.originalSize,
      compressedSize: result.compressedSize,
      pdfBytes: result.bytes,
    }
    self.postMessage(response, { transfer: [result.bytes.buffer] })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'PDF 압축 중 오류가 발생했습니다.'
    const response: WorkerResponse = { jobId, type: 'error', message }
    self.postMessage(response)
  }
}