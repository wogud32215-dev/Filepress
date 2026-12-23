import type { PDFDocumentProxy } from 'pdfjs-dist'
import {
  getCachedThumbnail,
  setCachedThumbnail,
} from './thumbnailCache'

const DEFAULT_SCALE = 0.35

export async function renderPageThumbnail(
  documentId: string,
  doc: PDFDocumentProxy,
  pageIndex: number,
  scale = DEFAULT_SCALE,
): Promise<string> {
  const cached = getCachedThumbnail(documentId, pageIndex, scale)
  if (cached) return cached

  const page = await doc.getPage(pageIndex + 1)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('캔버스를 만들 수 없습니다.')
  }

  await page.render({ canvasContext: ctx, viewport, canvas }).promise
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82)
  setCachedThumbnail(documentId, pageIndex, scale, dataUrl)
  return dataUrl
}