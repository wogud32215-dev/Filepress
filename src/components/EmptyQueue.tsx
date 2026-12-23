import { Files, Upload } from 'lucide-react'

export function EmptyQueue() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/90 bg-slate-50/80 px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/40">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800 dark:ring-slate-700">
        <Files className="h-7 w-7 text-slate-400" aria-hidden />
      </div>
      <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
        아직 추가된 파일이 없어요
      </p>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
        위 영역에 파일을 끌어다 놓거나, 여러 장을 한 번에 선택해 압축을
        시작하세요.
      </p>
      <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">
        <Upload className="h-3.5 w-3.5" aria-hidden />
        드래그 앤 드롭 지원
      </p>
    </div>
  )
}