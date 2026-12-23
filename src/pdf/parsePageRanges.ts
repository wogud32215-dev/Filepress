export type PageRange = { start: number; end: number }

export type ParsePageRangesResult =
  | { ok: true; ranges: PageRange[] }
  | { ok: false; error: string }

/** 1-based inclusive ranges like `1-3, 5, 7-10` → 0-based active indices. */
export function parsePageRanges(
  input: string,
  activePageCount: number,
): ParsePageRangesResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { ok: false, error: '범위를 입력해 주세요.' }
  }
  if (activePageCount <= 0) {
    return { ok: false, error: '나눌 페이지가 없습니다.' }
  }

  const parts = trimmed.split(/[,，]/).map((p) => p.trim()).filter(Boolean)
  const ranges: PageRange[] = []

  for (const part of parts) {
    const span = part.match(/^(\d+)\s*-\s*(\d+)$/)
    if (span) {
      const from = Number(span[1])
      const to = Number(span[2])
      if (!Number.isFinite(from) || !Number.isFinite(to) || from < 1 || to < from) {
        return { ok: false, error: `잘못된 범위: ${part}` }
      }
      if (to > activePageCount) {
        return {
          ok: false,
          error: `범위 ${part}는 현재 ${activePageCount}페이지를 넘습니다.`,
        }
      }
      ranges.push({ start: from - 1, end: to - 1 })
      continue
    }

    const single = part.match(/^(\d+)$/)
    if (single) {
      const page = Number(single[1])
      if (page < 1 || page > activePageCount) {
        return {
          ok: false,
          error: `페이지 ${page}는 1~${activePageCount} 사이여야 합니다.`,
        }
      }
      ranges.push({ start: page - 1, end: page - 1 })
      continue
    }

    return { ok: false, error: `인식할 수 없는 형식: ${part}` }
  }

  return { ok: true, ranges }
}