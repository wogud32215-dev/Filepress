export type PageRotation = 0 | 90 | 180 | 270

export type PageItem = {
  id: string
  sourceIndex: number
  rotation: PageRotation
  removed?: boolean
}

export function createPageItems(pageCount: number): PageItem[] {
  return Array.from({ length: pageCount }, (_, sourceIndex) => ({
    id: crypto.randomUUID(),
    sourceIndex,
    rotation: 0,
  }))
}

export function activePageItems(items: PageItem[]): PageItem[] {
  return items.filter((item) => !item.removed)
}