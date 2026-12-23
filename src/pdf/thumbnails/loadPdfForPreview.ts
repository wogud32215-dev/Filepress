import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist'
import { ensurePdfJsWorkers } from './pdfjsSetup'

const docCache = new Map<string, Promise<PDFDocumentProxy>>()

export function loadPdfForPreview(
  documentId: string,
  bytes: Uint8Array,
): Promise<PDFDocumentProxy> {
  const existing = docCache.get(documentId)
  if (existing) return existing

  ensurePdfJsWorkers()
  const task = getDocument({ data: bytes.slice() })
  const promise = task.promise
  docCache.set(documentId, promise)
  return promise
}

export async function releasePdfPreview(documentId: string): Promise<void> {
  const pending = docCache.get(documentId)
  docCache.delete(documentId)
  if (pending) {
    try {
      const doc = await pending
      await doc.cleanup()
    } catch {
      // ignore teardown errors
    }
  }
}