import {
  JpegEmbedder,
  PDFArray,
  PDFBool,
  PDFDocument,
  PDFName,
  PDFRawStream,
  decodePDFRawStream,
  type PDFDict,
  type PDFRef,
} from 'pdf-lib'
import type { ImagePresetOptions } from '../presets'
import { applyStencilMask } from './pdfBinaryMask'
import {
  barePdfName,
  getNumber,
  isAllowedImageColorSpace,
  rawSampleComponents,
} from './pdfImageColorSpace'

export interface PdfCompressCoreResult {
  bytes: Uint8Array
  alreadyOptimized: boolean
  originalSize: number
  compressedSize: number
}

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas
type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** Skip 1-bit mask images and soft masks; JPEG+stencil Mask is handled separately. */
function shouldSkipImageStream(dict: PDFDict): boolean {
  if (dict.lookup(PDFName.of('ImageMask')) === PDFBool.True) return true
  if (dict.lookup(PDFName.of('SMask'))) return true
  return false
}

function filterChainIncludes(dict: PDFDict, name: string): boolean {
  const filter = dict.lookup(PDFName.of('Filter'))
  if (filter instanceof PDFName) {
    return barePdfName(filter) === name
  }
  if (filter instanceof PDFArray) {
    for (let i = 0; i < filter.size(); i++) {
      const entry = filter.get(i)
      if (entry instanceof PDFName && barePdfName(entry) === name) return true
    }
  }
  return false
}

function isSupportedImageStream(stream: PDFRawStream): boolean {
  const dict = stream.dict
  const subtype = dict.lookup(PDFName.of('Subtype'))
  if (subtype !== PDFName.of('Image')) return false
  if (shouldSkipImageStream(dict)) return false
  if (!isAllowedImageColorSpace(dict)) return false
  if (filterChainIncludes(dict, 'JPXDecode')) return false
  if (filterChainIncludes(dict, 'JBIG2Decode')) return false

  const bpc = getNumber(dict, 'BitsPerComponent') ?? 8
  if (bpc !== 8) return false

  return true
}

function scaleDimensions(
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  if (width <= maxWidth && height <= maxHeight) {
    return { width, height }
  }
  const scale = Math.min(maxWidth / width, maxHeight / height)
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

function createCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

async function canvasToJpeg(
  canvas: AnyCanvas,
  quality: number,
): Promise<Blob> {
  if (canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type: 'image/jpeg', quality })
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('JPEG 변환에 실패했습니다.'))
      },
      'image/jpeg',
      quality,
    )
  })
}

function isDctOnly(stream: PDFRawStream): boolean {
  const filter = stream.dict.lookup(PDFName.of('Filter'))
  if (filter instanceof PDFName) {
    return barePdfName(filter) === 'DCTDecode'
  }
  return false
}

async function openImageStream(
  stream: PDFRawStream,
  context: PDFDocument['context'],
): Promise<ImageBitmap | null> {
  const dict = stream.dict
  const width = getNumber(dict, 'Width')
  const height = getNumber(dict, 'Height')
  if (!width || !height) return null

  let bitmap: ImageBitmap | null = null

  if (filterChainIncludes(dict, 'DCTDecode')) {
    let bytes = stream.getContents()
    if (!isDctOnly(stream)) {
      try {
        bytes = decodePDFRawStream(stream).decode()
      } catch {
        return null
      }
    }
    const blob = new Blob([bytes.slice()], { type: 'image/jpeg' })
    bitmap = await createImageBitmap(blob)
  } else if (
    filterChainIncludes(dict, 'FlateDecode') ||
    !dict.lookup(PDFName.of('Filter'))
  ) {
    let decoded: Uint8Array
    try {
      decoded = decodePDFRawStream(stream).decode()
    } catch {
      return null
    }

    const components = rawSampleComponents(
      dict,
      context,
      decoded.byteLength,
      width,
      height,
    )
    if (!components) return null

    const rgba = new Uint8ClampedArray(width * height * 4)
    for (let i = 0; i < width * height; i++) {
      const o = i * 4
      if (components === 1) {
        const g = decoded[i]
        rgba[o] = g
        rgba[o + 1] = g
        rgba[o + 2] = g
        rgba[o + 3] = 255
      } else {
        const s = i * 3
        rgba[o] = decoded[s]
        rgba[o + 1] = decoded[s + 1]
        rgba[o + 2] = decoded[s + 2]
        rgba[o + 3] = 255
      }
    }

    const canvas = createCanvas(width, height)
    const ctx = canvas.getContext('2d') as Ctx2D
    if (!ctx || !('putImageData' in ctx)) return null
    ctx.putImageData(new ImageData(rgba, width, height), 0, 0)
    bitmap = await createImageBitmap(canvas)
  }

  if (!bitmap) return null

  if (dict.lookup(PDFName.of('Mask'))) {
    const flattened = await applyStencilMask(
      bitmap,
      dict,
      context,
      width,
      height,
    )
    if (!flattened) {
      bitmap.close()
      return null
    }
    return flattened
  }

  return bitmap
}

async function encodeCanvasJpeg(
  canvas: AnyCanvas,
  quality: number,
): Promise<Uint8Array> {
  const jpegBlob = await canvasToJpeg(canvas, quality)
  return new Uint8Array(await jpegBlob.arrayBuffer())
}

function pdfBaseDimensions(
  sourceWidth: number,
  sourceHeight: number,
  preset: ImagePresetOptions,
): { width: number; height: number } {
  const longEdge = Math.max(sourceWidth, sourceHeight)
  const cap = preset.pdfMaxLongEdge
  let scale = 1
  if (longEdge > cap) {
    scale = cap / longEdge
  }
  const scaledW = Math.max(1, Math.round(sourceWidth * scale))
  const scaledH = Math.max(1, Math.round(sourceHeight * scale))
  return scaleDimensions(scaledW, scaledH, preset.maxWidth, preset.maxHeight)
}

async function renderJpegUnderBudget(
  bitmap: ImageBitmap,
  targetWidth: number,
  targetHeight: number,
  preset: ImagePresetOptions,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const canvas = createCanvas(targetWidth, targetHeight)
  const ctx = canvas.getContext('2d') as Ctx2D
  if (!ctx) return null

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, targetWidth, targetHeight)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight)

  let quality = preset.jpegQuality
  while (quality >= 0.42) {
    const bytes = await encodeCanvasJpeg(canvas, quality)
    if (bytes.byteLength < maxBytes) {
      return bytes
    }
    quality -= 0.05
  }
  return null
}

/** PDF: 해상도 단계별 축소 후 원본 스트림보다 작은 JPEG만 반환 */
async function recompressBitmapForPdf(
  bitmap: ImageBitmap,
  preset: ImagePresetOptions,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const sourceWidth = bitmap.width
  const sourceHeight = bitmap.height
  const base = pdfBaseDimensions(sourceWidth, sourceHeight, preset)
  const scaleSteps = [1, 0.88, 0.76, 0.64, 0.52]

  try {
    for (const step of scaleSteps) {
      const width = Math.max(48, Math.round(base.width * step))
      const height = Math.max(48, Math.round(base.height * step))
      const bytes = await renderJpegUnderBudget(
        bitmap,
        width,
        height,
        preset,
        maxBytes,
      )
      if (bytes) return bytes
    }
    return null
  } finally {
    bitmap.close()
  }
}

async function savePdfSmallest(pdfDoc: PDFDocument): Promise<Uint8Array> {
  const withObjectStreams = await pdfDoc.save({
    useObjectStreams: true,
    addDefaultPage: false,
  })
  const withoutObjectStreams = await pdfDoc.save({
    useObjectStreams: false,
    addDefaultPage: false,
  })
  return withObjectStreams.byteLength <= withoutObjectStreams.byteLength
    ? withObjectStreams
    : withoutObjectStreams
}

function listImageStreams(
  pdfDoc: PDFDocument,
): Array<{ ref: PDFRef; stream: PDFRawStream }> {
  const found: Array<{ ref: PDFRef; stream: PDFRawStream }> = []
  for (const [ref, obj] of pdfDoc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue
    if (!isSupportedImageStream(obj)) continue
    found.push({ ref, stream: obj })
  }
  return found
}

export async function yieldToEventLoop(): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 0)
  })
}

export async function compressPdfBytesChunked(
  pdfBytes: Uint8Array,
  preset: ImagePresetOptions,
  onProgress?: (percent: number) => void,
): Promise<PdfCompressCoreResult> {
  const pdfDoc = await PDFDocument.load(pdfBytes, {
    ignoreEncryption: true,
    updateMetadata: false,
  })

  const images = listImageStreams(pdfDoc)
  const originalSize = pdfBytes.byteLength
  const total = images.length

  if (total === 0) {
    onProgress?.(100)
    return {
      bytes: pdfBytes,
      alreadyOptimized: true,
      originalSize,
      compressedSize: originalSize,
    }
  }

  let processed = 0
  let replaced = 0

  for (const { ref, stream } of images) {
    const dict = stream.dict
    const width = getNumber(dict, 'Width')
    const height = getNumber(dict, 'Height')
    const originalStreamSize = stream.getContentsSize()

    if (width && height) {
      try {
        const bitmap = await openImageStream(stream, pdfDoc.context)
        if (bitmap) {
          const jpegBytes = await recompressBitmapForPdf(
            bitmap,
            preset,
            originalStreamSize,
          )
          if (
            jpegBytes &&
            jpegBytes.byteLength < originalStreamSize
          ) {
            const embedder = await JpegEmbedder.for(jpegBytes)
            await embedder.embedIntoContext(pdfDoc.context, ref)
            replaced += 1
          }
        }
      } catch {
        // keep original stream
      }
    }

    processed += 1
    onProgress?.(Math.min(95, Math.round((processed / total) * 95)))
    await yieldToEventLoop()
  }

  if (replaced === 0) {
    onProgress?.(100)
    return {
      bytes: pdfBytes,
      alreadyOptimized: true,
      originalSize,
      compressedSize: originalSize,
    }
  }

  onProgress?.(97)
  const saved = await savePdfSmallest(pdfDoc)
  if (saved.byteLength >= originalSize) {
    onProgress?.(100)
    return {
      bytes: pdfBytes,
      alreadyOptimized: true,
      originalSize,
      compressedSize: originalSize,
    }
  }

  onProgress?.(100)
  return {
    bytes: saved,
    alreadyOptimized: false,
    originalSize,
    compressedSize: saved.byteLength,
  }
}