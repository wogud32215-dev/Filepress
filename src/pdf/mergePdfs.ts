import { PDFDocument } from 'pdf-lib'
import { PDF_LOAD_OPTIONS } from './pdfLoadOptions'

export async function mergePdfByteArrays(
  fileBytesList: Uint8Array[],
): Promise<Uint8Array> {
  const out = await PDFDocument.create()

  for (const pdfBytes of fileBytesList) {
    const src = await PDFDocument.load(pdfBytes, PDF_LOAD_OPTIONS)
    const indices = src.getPageIndices()
    const copied = await out.copyPages(src, indices)
    for (const page of copied) {
      out.addPage(page)
    }
  }

  return out.save()
}

export async function mergePdfFiles(files: File[]): Promise<Uint8Array> {
  const buffers: Uint8Array[] = []
  for (const file of files) {
    buffers.push(new Uint8Array(await file.arrayBuffer()))
  }
  return mergePdfByteArrays(buffers)
}