import { CloudUpload } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'

interface PdfDropZoneProps {
  onFiles: (files: File[]) => void
  disabled?: boolean
  multiple?: boolean
  hint?: string
}

export function PdfDropZone({
  onFiles,
  disabled,
  multiple = true,
  hint = 'PDF만 선택할 수 있습니다.',
}: PdfDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const filterPdf = useCallback((files: FileList | File[]): File[] => {
    return Array.from(files).filter(
      (f) =>
        f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    )
  }, [])

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      if (disabled || files.length === 0) return
      const pdfs = filterPdf(files)
      if (pdfs.length > 0) onFiles(multiple ? pdfs : [pdfs[0]])
    },
    [disabled, filterPdf, multiple, onFiles],
  )

  return (
    <div className="relative">
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragEnter={(e) => {
          e.preventDefault()
          if (!disabled) setDragOver(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          if (!disabled) setDragOver(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setDragOver(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={[
          'relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300',
          disabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer',
          dragOver
            ? 'scale-[1.01] border-violet-500 bg-violet-50/90 shadow-lg shadow-violet-500/10'
            : 'border-slate-200/90 bg-gradient-to-b from-white to-slate-50/80 hover:border-violet-400/80 hover:shadow-md',
        ].join(' ')}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple={multiple}
          accept="application/pdf,.pdf"
          disabled={disabled}
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <div
          className={[
            'mb-4 flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm ring-1 transition',
            dragOver
              ? 'bg-violet-600 text-white ring-violet-500/30'
              : 'bg-white text-violet-700 ring-slate-200/80',
          ].join(' ')}
        >
          <CloudUpload className="h-8 w-8" aria-hidden />
        </div>
        <p className="text-lg font-semibold tracking-tight text-slate-900">
          PDF를 놓거나 클릭해 선택
        </p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          {hint}
        </p>
        <span className="mt-5 rounded-full bg-slate-100/90 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase">
          PDF
        </span>
      </div>
    </div>
  )
}