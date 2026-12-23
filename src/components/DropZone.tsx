import { CloudUpload } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'

const FORMAT_CHIPS = [
  'JPG',
  'PNG',
  'WebP',
  'PDF',
  'XLSX',
  'PPTX',
  'DOCX',
  'HWPX',
] as const

interface DropZoneProps {
  onFiles: (files: FileList | File[]) => void
  disabled?: boolean
}

export function DropZone({ onFiles, disabled }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const handleFiles = useCallback(
    (files: FileList | File[]) => {
      if (disabled || files.length === 0) return
      onFiles(files)
    },
    [disabled, onFiles],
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
            ? 'scale-[1.01] border-teal-500 bg-teal-50/90 shadow-lg shadow-teal-500/10 dark:bg-teal-950/50 dark:shadow-teal-500/5'
            : 'border-slate-200/90 bg-gradient-to-b from-white to-slate-50/80 hover:border-teal-400/80 hover:shadow-md dark:border-slate-600/80 dark:from-slate-900/60 dark:to-slate-900/40 dark:hover:border-teal-500/50',
        ].join(' ')}
      >
        {dragOver && (
          <div
            className="upload-shimmer pointer-events-none absolute inset-0"
            aria-hidden
          />
        )}
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          multiple
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.pdf,.xlsx,.pptx,.docx,.hwpx,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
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
              ? 'bg-teal-600 text-white ring-teal-500/30'
              : 'animate-float-soft bg-white text-teal-700 ring-slate-200/80 dark:bg-slate-800 dark:text-teal-400 dark:ring-slate-600',
          ].join(' ')}
        >
          <CloudUpload className="h-8 w-8" aria-hidden />
        </div>
        <p className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          파일을 놓거나 클릭해 선택
        </p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          여러 파일을 동시에 올릴 수 있습니다. 구형 HWP는 HWPX로 저장 후
          업로드해 주세요.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-1.5">
          {FORMAT_CHIPS.map((fmt) => (
            <span
              key={fmt}
              className="rounded-full bg-slate-100/90 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-slate-600 uppercase dark:bg-slate-800 dark:text-slate-400"
            >
              {fmt}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}