import {
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType,
  Presentation,
  type LucideIcon,
} from 'lucide-react'

export function fileKindMeta(filename: string): {
  icon: LucideIcon
  label: string
  chipClass: string
} {
  const lower = filename.toLowerCase()
  if (/\.(jpe?g|png|webp)$/.test(lower)) {
    return {
      icon: FileImage,
      label: '이미지',
      chipClass: 'bg-violet-100 text-violet-800',
    }
  }
  if (lower.endsWith('.pdf')) {
    return {
      icon: FileText,
      label: 'PDF',
      chipClass: 'bg-rose-100 text-rose-800',
    }
  }
  if (lower.endsWith('.xlsx')) {
    return {
      icon: FileSpreadsheet,
      label: 'Excel',
      chipClass: 'bg-emerald-100 text-emerald-800',
    }
  }
  if (lower.endsWith('.pptx')) {
    return {
      icon: Presentation,
      label: 'PowerPoint',
      chipClass: 'bg-orange-100 text-orange-800',
    }
  }
  if (/\.(docx|hwpx)$/.test(lower)) {
    return {
      icon: FileType,
      label: '문서',
      chipClass: 'bg-sky-100 text-sky-800',
    }
  }
  return {
    icon: FileText,
    label: '파일',
    chipClass: 'bg-slate-100 text-slate-700',
  }
}