import { buildPdfFromPageItems } from './buildFromPageItems'
import type { PageItem } from './types'
import { activePageItems } from './types'
import type { PageRange } from './parsePageRanges'

function chunkBySplitPositions(
  active: PageItem[],
  splitAfterPositions: number[],
): PageItem[][] {
  if (active.length === 0) return []
  const cuts = [...new Set(splitAfterPositions)]
    .filter((pos) => pos >= 0 && pos < active.length - 1)
    .sort((a, b) => a - b)

  const chunks: PageItem[][] = []
  let start = 0
  for (const pos of cuts) {
    chunks.push(active.slice(start, pos + 1))
    start = pos + 1
  }
  chunks.push(active.slice(start))
  return chunks.filter((chunk) => chunk.length > 0)
}

export async function splitPdfByMarkers(
  sourceBytes: Uint8Array,
  items: PageItem[],
  splitAfterPositions: number[],
): Promise<Uint8Array[]> {
  const active = activePageItems(items)
  const chunks = chunkBySplitPositions(active, splitAfterPositions)
  const results: Uint8Array[] = []
  for (const chunk of chunks) {
    results.push(await buildPdfFromPageItems(sourceBytes, chunk))
  }
  return results
}

export async function splitPdfByRanges(
  sourceBytes: Uint8Array,
  items: PageItem[],
  ranges: PageRange[],
): Promise<Uint8Array[]> {
  const active = activePageItems(items)
  const results: Uint8Array[] = []

  for (const range of ranges) {
    const slice = active.slice(range.start, range.end + 1)
    if (slice.length === 0) continue
    results.push(await buildPdfFromPageItems(sourceBytes, slice))
  }

  return results
}