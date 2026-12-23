import { TrendingDown } from 'lucide-react'
import { formatBytes, formatReductionPercent } from '../utils/format'

interface SavingsSummaryBannerProps {
  totalOriginal: number
  totalCompressed: number
  doneCount: number
}

export function SavingsSummaryBanner({
  totalOriginal,
  totalCompressed,
  doneCount,
}: SavingsSummaryBannerProps) {
  if (doneCount === 0 || totalOriginal <= 0) return null

  const percent = formatReductionPercent(totalOriginal, totalCompressed)
  const saved = Math.max(0, totalOriginal - totalCompressed)

  return (
    <div
      className="mb-4 flex flex-col gap-3 rounded-2xl border border-teal-200/80 bg-gradient-to-r from-teal-50 to-emerald-50/80 px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
      role="status"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white">
          <TrendingDown className="h-5 w-5" aria-hidden />
        </div>
        <p className="text-sm font-semibold text-slate-900 sm:text-base">
          총{' '}
          <span className="tabular-nums">{formatBytes(totalOriginal)}</span>
          {' → '}
          <span className="tabular-nums text-teal-800">
            {formatBytes(totalCompressed)}
          </span>
          {percent > 0 && (
            <span className="mt-1 block text-teal-700 sm:mt-0 sm:inline sm:ml-2">
              ({percent}% 절감 · {formatBytes(saved)} 절약)
            </span>
          )}
          {percent === 0 && saved === 0 && (
            <span className="mt-1 block font-normal text-slate-600 sm:mt-0 sm:inline sm:ml-2">
              (이미 최적화된 항목 위주)
            </span>
          )}
        </p>
      </div>
      <p className="shrink-0 text-xs font-medium text-slate-600 sm:text-right">
        완료 {doneCount}개 기준
      </p>
    </div>
  )
}