import { buildPdfFromPageItems } from './buildFromPageItems'
import { mergePdfByteArrays } from './mergePdfs'
import type { PageItem } from './types'

type MergeRequest = {
  jobId: string
  type: 'merge'
  files: Uint8Array[]
}

type BuildRequest = {
  jobId: string
  type: 'build'
  sourceBytes: Uint8Array
  items: PageItem[]
}

type WorkerRequest = MergeRequest | BuildRequest

type WorkerResponse =
  | { jobId: string; type: 'progress'; progress: number }
  | { jobId: string; type: 'done'; pdfBytes: Uint8Array }
  | { jobId: string; type: 'error'; message: string }

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const data = event.data

  try {
    const postProgress = (progress: number) => {
      const msg: WorkerResponse = { jobId: data.jobId, type: 'progress', progress }
      self.postMessage(msg)
    }

    let pdfBytes: Uint8Array

    if (data.type === 'merge') {
      postProgress(5)
      const total = data.files.length
      const buffers: Uint8Array[] = []
      for (let i = 0; i < total; i++) {
        buffers.push(data.files[i])
        postProgress(5 + Math.round(((i + 1) / total) * 70))
      }
      pdfBytes = await mergePdfByteArrays(buffers)
      postProgress(95)
    } else {
      postProgress(10)
      pdfBytes = await buildPdfFromPageItems(data.sourceBytes, data.items)
      postProgress(95)
    }

    const response: WorkerResponse = {
      jobId: data.jobId,
      type: 'done',
      pdfBytes,
    }
    self.postMessage(response, { transfer: [pdfBytes.buffer] })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'PDF 처리 중 오류가 발생했습니다.'
    const response: WorkerResponse = { jobId: data.jobId, type: 'error', message }
    self.postMessage(response)
  }
}