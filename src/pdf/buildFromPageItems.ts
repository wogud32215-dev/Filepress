import { degrees, PDFDocument } from 'pdf-lib'
import type { PageItem } from './types'
import { activePageItems } from './types'
import { PDF_LOAD_OPTIONS } from './pdfLoadOptions'

export async function buildPdfFromPageItems(
  sourceBytes: Uint8Array,
  items: PageItem[],
): Promise<Uint8Array> {
  const src = await PDFDocument.load(sourceBytes, PDF_LOAD_OPTIONS)
  const out = await PDFDocument.create()
  const ordered = activePageItems(items)

  for (const item of ordered) {
    const [page] = await out.copyPages(src, [item.sourceIndex])
    page.setRotation(degrees(item.rotation))
    out.addPage(page)
  }

  return out.save()
}