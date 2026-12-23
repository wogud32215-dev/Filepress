const MAX_ENTRIES = 200

type CacheKey = string

const cache = new Map<CacheKey, string>()
const order: CacheKey[] = []

function makeKey(documentId: string, pageIndex: number, scale: number): CacheKey {
  return `${documentId}:${pageIndex}:${scale}`
}

export function getCachedThumbnail(
  documentId: string,
  pageIndex: number,
  scale: number,
): string | undefined {
  return cache.get(makeKey(documentId, pageIndex, scale))
}

export function setCachedThumbnail(
  documentId: string,
  pageIndex: number,
  scale: number,
  dataUrl: string,
): void {
  const key = makeKey(documentId, pageIndex, scale)
  if (!cache.has(key)) {
    order.push(key)
  }
  cache.set(key, dataUrl)

  while (order.length > MAX_ENTRIES) {
    const oldest = order.shift()
    if (oldest) cache.delete(oldest)
  }
}

export function clearThumbnailCacheForDocument(documentId: string): void {
  const prefix = `${documentId}:`
  for (const key of [...cache.keys()]) {
    if (key.startsWith(prefix)) {
      cache.delete(key)
      const idx = order.indexOf(key)
      if (idx >= 0) order.splice(idx, 1)
    }
  }
}