import {
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  decodePDFRawStream,
  type PDFContext,
  type PDFDict,
  type PDFObject,
} from 'pdf-lib'

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas
type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

function createCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function decode1bppMask(
  maskStream: PDFRawStream,
  width: number,
  height: number,
): Uint8Array | null {
  const maskDict = maskStream.dict
  const maskW =
    maskDict.lookup(PDFName.of('Width'), PDFNumber)?.asNumber() ?? width
  const maskH =
    maskDict.lookup(PDFName.of('Height'), PDFNumber)?.asNumber() ?? height

  let decoded: Uint8Array
  try {
    decoded = decodePDFRawStream(maskStream).decode()
  } catch {
    return null
  }

  const rowBytes = Math.ceil(maskW / 8)
  const out = new Uint8Array(width * height)

  for (let y = 0; y < height; y++) {
    const my = Math.min(y, maskH - 1)
    for (let x = 0; x < width; x++) {
      const mx = Math.min(x, maskW - 1)
      const byteIndex = my * rowBytes + Math.floor(mx / 8)
      const bit = 7 - (mx % 8)
      const on = byteIndex < decoded.length ? (decoded[byteIndex] >> bit) & 1 : 0
      out[y * width + x] = on
    }
  }

  return out
}

function resolveMaskStream(
  maskEntry: PDFObject,
  context: PDFContext,
): PDFRawStream | null {
  if (maskEntry instanceof PDFRawStream) return maskEntry
  if (maskEntry instanceof PDFRef) {
    const resolved = context.lookup(maskEntry)
    if (resolved instanceof PDFRawStream) return resolved
  }
  return null
}

export async function applyStencilMask(
  bitmap: ImageBitmap,
  dict: PDFDict,
  context: PDFContext,
  width: number,
  height: number,
): Promise<ImageBitmap | null> {
  const maskEntry = dict.lookup(PDFName.of('Mask'))
  if (!maskEntry) return bitmap

  const maskStream = resolveMaskStream(maskEntry, context)
  if (!maskStream) return null

  const maskBits = decode1bppMask(maskStream, width, height)
  if (!maskBits) return null

  const canvas = createCanvas(width, height)
  const ctx = canvas.getContext('2d') as Ctx2D
  if (!ctx || !('getImageData' in ctx)) {
    bitmap.close()
    return null
  }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const imageData = ctx.getImageData(0, 0, width, height)
  const { data } = imageData
  for (let i = 0; i < width * height; i++) {
    if (!maskBits[i]) {
      const o = i * 4
      data[o] = 255
      data[o + 1] = 255
      data[o + 2] = 255
      data[o + 3] = 255
    }
  }
  ctx.putImageData(imageData, 0, 0)
  return createImageBitmap(canvas)
}