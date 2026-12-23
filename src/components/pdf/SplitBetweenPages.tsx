import { Scissors } from 'lucide-react'

interface SplitBetweenPagesProps {
  active: boolean
  afterPageNumber: number
  onToggle: () => void
  disabled?: boolean
}

/** 페이지 썸네일 사이 세로 분리 슬롯 (문서 순서). */
export function SplitBetweenPages({
  active,
  afterPageNumber,
  onToggle,
  disabled,
}: SplitBetweenPagesProps) {
  const nextPage = afterPageNumber + 1

  return (
    <div
      className="flex shrink-0 flex-col items-center justify-center px-0.5 sm:px-1"
      role="separator"
      aria-label={
        active
          ? `${afterPageNumber}페이지와 ${nextPage}페이지 사이에서 파일이 나뉩니다`
          : `${afterPageNumber}페이지와 ${nextPage}페이지 사이에서 나누기`
      }
    >
      <button
        type="button"
        disabled={disabled}
        onClick={onToggle}
        aria-pressed={active}
        className={[
          'group relative flex min-h-[9rem] w-10 flex-col items-center justify-center gap-2 rounded-xl transition sm:min-h-[10.5rem] sm:w-12',
          active
            ? 'bg-gradient-to-b from-amber-100 via-amber-200 to-amber-100 shadow-inner ring-2 ring-amber-500 ring-offset-2'
            : 'border border-dashed border-slate-300 bg-slate-50/80 hover:border-amber-400 hover:bg-amber-50/90',
        ].join(' ')}
      >
        <div
          className={[
            'absolute inset-y-3 left-1/2 w-0.5 -translate-x-1/2 rounded-full',
            active ? 'bg-amber-600' : 'bg-slate-300 group-hover:bg-amber-400',
          ].join(' ')}
          aria-hidden
        />

        <Scissors
          className={[
            'relative z-10 h-4 w-4 shrink-0',
            active
              ? 'text-amber-800'
              : 'text-slate-400 group-hover:text-amber-700',
          ].join(' ')}
          aria-hidden
        />

        {active ? (
          <span className="relative z-10 max-w-[2.75rem] text-center text-[9px] leading-tight font-bold text-amber-950 sm:text-[10px]">
            파일
            <br />
            분리
          </span>
        ) : (
          <span className="relative z-10 max-w-[2.75rem] text-center text-[9px] leading-tight font-semibold text-slate-500 group-hover:text-amber-800 sm:text-[10px]">
            여기서
            <br />
            분리
          </span>
        )}
      </button>

      <p
        className={[
          'mt-1.5 text-center text-[10px] font-semibold tabular-nums',
          active ? 'text-amber-800' : 'text-slate-500',
        ].join(' ')}
      >
        {afterPageNumber}
        <span className="mx-0.5 font-normal text-slate-400">|</span>
        {nextPage}
      </p>
    </div>
  )
}