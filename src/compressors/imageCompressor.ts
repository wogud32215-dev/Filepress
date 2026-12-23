import { encodeBmp24, encodeBmp8Dithered } from './bmpEncoder'
import type { ImagePresetOptions } from './presets'

export interface CompressImageOptions {
  file: File
  preset: ImagePresetOptions
  onProgress?: (percent: number) => void
}

export interface CompressImageResult {
  blob: Blob
  alreadyOptimized: boolean
  originalSize: number
  compressedSize: number
}

type ImageKind = 'jpeg' | 'png' | 'webp'

function getImageKind(file: File): ImageKind | null {
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext === 'jpg' || ext === 'jpeg') return 'jpeg'
  if (ext === 'png') return 'png'
  if (ext === 'webp') return 'webp'
  if (file.type === 'image/jpeg') return 'jpeg'
  if (file.type === 'image/png') return 'png'
  if (file.type === 'image/webp') return 'webp'
  return null
}

async function loadImageElement(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.decoding = 'async'
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error('이미지를 불러올 수 없습니다.'))
      img.src = url
    })
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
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

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('압축 결과를 생성하지 못했습니다.'))
      },
      type,
      quality,
    )
  })
}

export async function compressImage(
  options: CompressImageOptions,
): Promise<CompressImageResult> {
  const { file, preset, onProgress } = options
  const originalSize = file.size
  const kind = getImageKind(file)

  if (!kind) {
    throw new Error('JPG, PNG, WebP 이미지만 지원합니다.')
  }

  onProgress?.(8)
  const img = await loadImageElement(file)
  onProgress?.(28)

  const { width, height } = scaleDimensions(
    img.naturalWidth,
    img.naturalHeight,
    preset.maxWidth,
    preset.maxHeight,
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) {
    throw new Error('Canvas를 사용할 수 없습니다.')
  }

  if (kind === 'jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }

  ctx.drawImage(img, 0, 0, width, height)
  onProgress?.(55)

  let compressedBlob: Blob
  if (kind === 'png') {
    compressedBlob = await canvasToBlob(canvas, 'image/png')
  } else if (kind === 'webp') {
    compressedBlob = await canvasToBlob(
      canvas,
      'image/webp',
      preset.webpQuality,
    )
  } else {
    compressedBlob = await canvasToBlob(
      canvas,
      'image/jpeg',
      preset.jpegQuality,
    )
  }

  onProgress?.(88)

  const compressedSize = compressedBlob.size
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
    blob: compressedBlob,
    alreadyOptimized: false,
    originalSize,
    compressedSize,
  }
}

export function isSupportedImageFile(file: File): boolean {
  return getImageKind(file) !== null
}

function isBmpFileName(fileName: string): boolean {
  return fileName.toLowerCase().endsWith('.bmp')
}

/** Document-embedded rasters (incl. HWPX BinData BMP). Standalone upload still JPG/PNG/WebP only. */
export async function compressEmbeddedRaster(
  options: CompressImageOptions,
): Promise<CompressImageResult> {
  const { file, preset, onProgress } = options

  if (!isBmpFileName(file.name)) {
    return compressImage(options)
  }

  const originalSize = file.size
  onProgress?.(10)
  const img = await loadImageElement(file)
  onProgress?.(35)

  const naturalWidth = img.naturalWidth
  const naturalHeight = img.naturalHeight
  const { width, height } = scaleDimensions(
    naturalWidth,
    naturalHeight,
    preset.maxWidth,
    preset.maxHeight,
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: true })
  if (!ctx) {
    throw new Error('Canvas를 사용할 수 없습니다.')
  }

  ctx.drawImage(img, 0, 0, width, height)
  onProgress?.(60)

  const { data } = ctx.getImageData(0, 0, width, height)
  const resized = width !== naturalWidth || height !== naturalHeight

  const candidates: Blob[] = [
    encodeBmp8Dithered(data, width, height, preset.bmpPaletteColors),
  ]
  if (resized) {
    candidates.push(encodeBmp24(data, width, height))
  }

  let compressedBlob = candidates[0]
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i].size < compressedBlob.size) {
      compressedBlob = candidates[i]
    }
  }
  onProgress?.(88)

  const compressedSize = compressedBlob.size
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
    blob: compressedBlob,
    alreadyOptimized: false,
    originalSize,
    compressedSize,
  }
}