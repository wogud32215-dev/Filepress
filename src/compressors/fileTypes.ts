export type OfficeKind = 'xlsx' | 'pptx' | 'docx' | 'hwpx'

export type FileCategory =
  | { category: 'image' }
  | { category: 'office'; officeKind: OfficeKind }
  | { category: 'pdf' }
  | { category: 'hwp-legacy' }
  | { category: 'unsupported' }

export const HWP_LEGACY_MESSAGE =
  "구형 .hwp는 지원하지 않습니다. 한글 프로그램에서 .hwpx로 '다른 이름으로 저장' 후 올려주세요."

const OFFICE_EXTENSIONS: Record<string, OfficeKind> = {
  xlsx: 'xlsx',
  pptx: 'pptx',
  docx: 'docx',
  hwpx: 'hwpx',
}

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp'])

function fileExtension(file: File): string {
  const parts = file.name.split('.')
  if (parts.length < 2) return ''
  return parts.pop()!.toLowerCase()
}

export function classifyFile(file: File): FileCategory {
  const ext = fileExtension(file)

  if (ext === 'hwp') {
    return { category: 'hwp-legacy' }
  }

  if (IMAGE_EXTENSIONS.has(ext)) {
    return { category: 'image' }
  }

  const officeKind = OFFICE_EXTENSIONS[ext]
  if (officeKind) {
    return { category: 'office', officeKind }
  }

  if (ext === 'pdf' || file.type === 'application/pdf') {
    return { category: 'pdf' }
  }

  if (file.type.startsWith('image/')) {
    return { category: 'image' }
  }

  return { category: 'unsupported' }
}

export function isCompressibleFile(file: File): boolean {
  const kind = classifyFile(file)
  return (
    kind.category === 'image' ||
    kind.category === 'office' ||
    kind.category === 'pdf'
  )
}

export function queueStateForFile(file: File): {
  status: 'pending' | 'error'
  errorMessage?: string
} {
  const kind = classifyFile(file)
  if (kind.category === 'hwp-legacy') {
    return { status: 'error', errorMessage: HWP_LEGACY_MESSAGE }
  }
  if (kind.category === 'unsupported') {
    return {
      status: 'error',
      errorMessage:
        'JPG, PNG, WebP 이미지, PDF, XLSX, PPTX, DOCX, HWPX만 지원합니다.',
    }
  }
  return { status: 'pending' }
}