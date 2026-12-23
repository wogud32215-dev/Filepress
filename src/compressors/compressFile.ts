import { classifyFile } from './fileTypes'
import { compressImage } from './imageCompressor'
import { compressOfficeDocument } from './officeCompressor'
import { compressPdfDocument } from './pdfCompressor'
import type { ImagePresetOptions } from './presets'

export interface CompressFileResult {
  blob: Blob
  alreadyOptimized: boolean
  originalSize: number
  compressedSize: number
}

export async function compressFile(
  file: File,
  preset: ImagePresetOptions,
  onProgress?: (percent: number) => void,
): Promise<CompressFileResult> {
  const kind = classifyFile(file)

  if (kind.category === 'image') {
    return compressImage({ file, preset, onProgress })
  }

  if (kind.category === 'office') {
    return compressOfficeDocument({
      file,
      officeKind: kind.officeKind,
      preset,
      onProgress,
    })
  }

  if (kind.category === 'pdf') {
    return compressPdfDocument({ file, preset, onProgress })
  }

  throw new Error('지원하지 않는 파일 형식입니다.')
}