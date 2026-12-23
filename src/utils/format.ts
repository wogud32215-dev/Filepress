export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB'] as const
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )
  const value = bytes / 1024 ** i
  const digits = i === 0 ? 0 : value < 10 ? 1 : 0
  return `${value.toFixed(digits)} ${units[i]}`
}

export function formatReductionPercent(
  original: number,
  compressed: number,
): number {
  if (original <= 0) return 0
  return Math.max(0, Math.round((1 - compressed / original) * 100))
}