import JSZip from 'jszip'
import type { OfficeKind } from './fileTypes'
import { compressEmbeddedRaster } from './imageCompressor'
import type { ImagePresetOptions } from './presets'

export interface CompressOfficeOptions {
  file: File
  officeKind: OfficeKind
  preset: ImagePresetOptions
  onProgress?: (percent: number) => void
}

export interface CompressOfficeResult {
  blob: Blob
  alreadyOptimized: boolean
  originalSize: number
  compressedSize: number
}

const OOXML_MEDIA_PATTERNS = [
  /^xl\/media\//i,
  /^ppt\/media\//i,
  /^word\/media\//i,
]

const RASTER_IMAGE_PATTERN = /\.(jpe?g|png|webp|bmp)$/i

function normalizeZipPath(path: string): string {
  return path.replace(/\\/g, '/').replace(/^\.\//, '')
}

function isRasterMediaEntry(path: string, officeKind: OfficeKind): boolean {
  const normalized = normalizeZipPath(path)
  if (RASTER_IMAGE_PATTERN.test(normalized)) {
    if (OOXML_MEDIA_PATTERNS.some((pattern) => pattern.test(normalized))) {
      return true
    }
    if (/^BinData\//i.test(normalized)) {
      return true
    }
    if (
      officeKind === 'hwpx' &&
      /^Preview\/.+\.(jpe?g|png|webp)$/i.test(normalized)
    ) {
      return true
    }
  }
  return false
}

function mimeTypeForPath(path: string): string {
  const lower = path.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.bmp')) return 'image/bmp'
  return 'image/jpeg'
}

async function generateHwpxArchive(zip: JSZip): Promise<Blob> {
  const newZip = new JSZip()
  const paths = Object.keys(zip.files).filter((name) => !zip.files[name].dir)

  const mimetypePath = paths.find((name) => name.toLowerCase() === 'mimetype')
  const otherPaths = paths
    .filter((name) => name.toLowerCase() !== 'mimetype')
    .sort((a, b) => a.localeCompare(b))

  if (mimetypePath) {
    const mimetypeData = await zip.file(mimetypePath)!.async('uint8array')
    newZip.file('mimetype', mimetypeData, { compression: 'STORE' })
  }

  for (const path of otherPaths) {
    const entry = zip.file(path)
    if (!entry) continue
    const data = await entry.async('uint8array')
    const stored = entry.options?.compression === 'STORE'
    newZip.file(path, data, {
      compression: stored ? 'STORE' : 'DEFLATE',
    })
  }

  return newZip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
}

async function generateOfficeArchive(
  zip: JSZip,
  officeKind: OfficeKind,
): Promise<Blob> {
  if (officeKind === 'hwpx') {
    return generateHwpxArchive(zip)
  }
  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
}

function fileNameFromZipPath(path: string): string {
  const segments = normalizeZipPath(path).split('/')
  return segments[segments.length - 1] ?? path
}

export async function compressOfficeDocument(
  options: CompressOfficeOptions,
): Promise<CompressOfficeResult> {
  const { file, officeKind, preset, onProgress } = options
  const originalSize = file.size

  onProgress?.(2)
  const zip = await JSZip.loadAsync(await file.arrayBuffer())

  const mediaPaths = Object.keys(zip.files)
    .filter((name) => !zip.files[name].dir)
    .filter((name) => isRasterMediaEntry(name, officeKind))

  const totalImages = mediaPaths.length

  if (totalImages === 0) {
    onProgress?.(100)
    return {
      blob: file,
      alreadyOptimized: true,
      originalSize,
      compressedSize: originalSize,
    }
  }

  let processed = 0
  let replacedCount = 0

  for (const path of mediaPaths) {
    const entry = zip.file(path)
    if (!entry) continue

    const originalBytes = new Uint8Array(await entry.async('uint8array'))
    const innerName = fileNameFromZipPath(path)
    const innerFile = new File([originalBytes], innerName, {
      type: mimeTypeForPath(path),
    })

    const imageResult = await compressEmbeddedRaster({
      file: innerFile,
      preset,
    })

    const outputBytes = new Uint8Array(await imageResult.blob.arrayBuffer())
    if (
      !imageResult.alreadyOptimized &&
      outputBytes.byteLength < originalBytes.byteLength
    ) {
      zip.file(path, outputBytes)
      replacedCount += 1
    }

    processed += 1
    const percent = Math.min(
      95,
      Math.round((processed / totalImages) * 95),
    )
    onProgress?.(percent)
  }

  if (replacedCount === 0) {
    onProgress?.(100)
    return {
      blob: file,
      alreadyOptimized: true,
      originalSize,
      compressedSize: originalSize,
    }
  }

  onProgress?.(97)
  const packed = await generateOfficeArchive(zip, officeKind)
  const compressedSize = packed.size

  if (compressedSize >= originalSize) {
    onProgress?.(100)
    return {
      blob: file,
      alreadyOptimized: true,
      originalSize,
      compressedSize: originalSize,
    }
  }

  onProgress?.(100)
  return {
    blob: packed,
    alreadyOptimized: false,
    originalSize,
    compressedSize,
  }
}