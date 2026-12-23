import { GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

let configured = false

export function ensurePdfJsWorkers(): void {
  if (configured) return
  GlobalWorkerOptions.workerSrc = workerUrl
  GlobalWorkerOptions.rendererSrc = workerUrl
  configured = true
}