import { PDFDocument } from 'pdf-lib'
import { PDF_LOAD_OPTIONS } from './pdfLoadOptions'

export async function countPdfPages(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, PDF_LOAD_OPTIONS)
  return doc.getPageCount()
}

export async function countPdfPagesFromFile(file: File): Promise<number> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  return countPdfPages(bytes)
}