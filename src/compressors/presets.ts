export type PresetId = 'high' | 'balanced' | 'max'

export interface ImagePresetOptions {
  maxWidth: number
  maxHeight: number
  jpegQuality: number
  webpQuality: number
  pngColors: number
  /** HWPX/Office embedded BMP palette size (dithered) */
  bmpPaletteColors: number
  /** PDF 내장 사진 긴 변 상한(px) */
  pdfMaxLongEdge: number
}

export interface PresetDefinition {
  id: PresetId
  label: string
  subtitle: string
  options: ImagePresetOptions
}

export const COMPRESSION_PRESETS: PresetDefinition[] = [
  {
    id: 'high',
    label: '고화질',
    subtitle: '용량 소폭 감소',
    options: {
      maxWidth: 3840,
      maxHeight: 3840,
      jpegQuality: 0.9,
      webpQuality: 0.9,
      pngColors: 256,
      bmpPaletteColors: 256,
      pdfMaxLongEdge: 2400,
    },
  },
  {
    id: 'balanced',
    label: '균형',
    subtitle: '추천',
    options: {
      maxWidth: 2560,
      maxHeight: 2560,
      jpegQuality: 0.85,
      webpQuality: 0.85,
      pngColors: 256,
      bmpPaletteColors: 256,
      pdfMaxLongEdge: 1800,
    },
  },
  {
    id: 'max',
    label: '최대압축',
    subtitle: '웹 공유용',
    options: {
      maxWidth: 1920,
      maxHeight: 1920,
      jpegQuality: 0.78,
      webpQuality: 0.78,
      pngColors: 256,
      bmpPaletteColors: 224,
      pdfMaxLongEdge: 1280,
    },
  },
]

export const DEFAULT_PRESET_ID: PresetId = 'balanced'

export function getPresetById(id: PresetId): PresetDefinition {
  return (
    COMPRESSION_PRESETS.find((p) => p.id === id) ??
    COMPRESSION_PRESETS.find((p) => p.id === DEFAULT_PRESET_ID)!
  )
}