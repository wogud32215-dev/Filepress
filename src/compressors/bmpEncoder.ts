type Rgb = { r: number; g: number; b: number }

function sampleOpaqueRgb(
  rgba: Uint8ClampedArray,
  stride: number,
): Rgb[] {
  const samples: Rgb[] = []
  for (let i = 0; i < rgba.length; i += 4 * stride) {
    if (rgba[i + 3] < 128) continue
    samples.push({ r: rgba[i], g: rgba[i + 1], b: rgba[i + 2] })
  }
  if (samples.length === 0) {
    samples.push({ r: 255, g: 255, b: 255 })
  }
  return samples
}

function colorDistance(a: Rgb, b: Rgb): number {
  const dr = a.r - b.r
  const dg = a.g - b.g
  const db = a.b - b.b
  return dr * dr + dg * dg + db * db
}

function averageColors(pixels: Rgb[]): Rgb {
  let r = 0
  let g = 0
  let b = 0
  for (const p of pixels) {
    r += p.r
    g += p.g
    b += p.b
  }
  const n = pixels.length || 1
  return {
    r: Math.round(r / n),
    g: Math.round(g / n),
    b: Math.round(b / n),
  }
}

function splitChannel(pixels: Rgb[]): { channel: 'r' | 'g' | 'b'; mid: number } {
  let minR = 255
  let maxR = 0
  let minG = 255
  let maxG = 0
  let minB = 255
  let maxB = 0
  for (const p of pixels) {
    minR = Math.min(minR, p.r)
    maxR = Math.max(maxR, p.r)
    minG = Math.min(minG, p.g)
    maxG = Math.max(maxG, p.g)
    minB = Math.min(minB, p.b)
    maxB = Math.max(maxB, p.b)
  }
  const rangeR = maxR - minR
  const rangeG = maxG - minG
  const rangeB = maxB - minB
  if (rangeR >= rangeG && rangeR >= rangeB) {
    return { channel: 'r', mid: (minR + maxR) / 2 }
  }
  if (rangeG >= rangeB) {
    return { channel: 'g', mid: (minG + maxG) / 2 }
  }
  return { channel: 'b', mid: (minB + maxB) / 2 }
}

function channelSpread(pixels: Rgb[], channel: 'r' | 'g' | 'b'): number {
  let min = 255
  let max = 0
  for (const p of pixels) {
    const v = p[channel]
    if (v < min) min = v
    if (v > max) max = v
  }
  return max - min
}

function capSamples(samples: Rgb[], maxCount: number): Rgb[] {
  if (samples.length <= maxCount) return samples
  const capped: Rgb[] = []
  const step = samples.length / maxCount
  for (let i = 0; i < maxCount; i++) {
    capped.push(samples[Math.floor(i * step)])
  }
  return capped
}

function medianCutPalette(samples: Rgb[], maxColors: number): Rgb[] {
  let boxes: Rgb[][] = [capSamples(samples, 8192)]

  while (boxes.length < maxColors) {
    let splitIndex = -1
    let widest = -1
    for (let i = 0; i < boxes.length; i++) {
      if (boxes[i].length < 2) continue
      const { channel } = splitChannel(boxes[i])
      const spread = channelSpread(boxes[i], channel)
      if (spread > widest) {
        widest = spread
        splitIndex = i
      }
    }
    if (splitIndex < 0 || widest <= 0) break

    const { channel } = splitChannel(boxes[splitIndex])
    const target = boxes[splitIndex]
    target.sort((a, b) => a[channel] - b[channel])
    const mid = Math.floor(target.length / 2)
    const left = target.slice(0, mid)
    const right = target.slice(mid)
    boxes.splice(splitIndex, 1, left, right)
  }

  return boxes.map((box) => averageColors(box))
}

function nearestIndex(r: number, g: number, b: number, palette: Rgb[]): number {
  let best = 0
  let bestDist = Number.POSITIVE_INFINITY
  for (let i = 0; i < palette.length; i++) {
    const dist = colorDistance({ r, g, b }, palette[i])
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

function buildDitheredIndices(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  palette: Rgb[],
): Uint8Array {
  const indices = new Uint8Array(width * height)
  const errors = new Float32Array(width * height * 3)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x
      const o = idx * 4
      const er = errors[idx * 3]
      const eg = errors[idx * 3 + 1]
      const eb = errors[idx * 3 + 2]

      let r = rgba[o]
      let g = rgba[o + 1]
      let b = rgba[o + 2]
      if (rgba[o + 3] < 128) {
        r = 255
        g = 255
        b = 255
      }

      r = clampByte(r + er)
      g = clampByte(g + eg)
      b = clampByte(b + eb)

      const paletteIndex = nearestIndex(r, g, b, palette)
      indices[idx] = paletteIndex
      const chosen = palette[paletteIndex]

      const dr = r - chosen.r
      const dg = g - chosen.g
      const db = b - chosen.b

      distributeError(errors, width, height, x, y, dr, dg, db)
    }
  }

  return indices
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)))
}

function distributeError(
  errors: Float32Array,
  width: number,
  height: number,
  x: number,
  y: number,
  dr: number,
  dg: number,
  db: number,
): void {
  const add = (nx: number, ny: number, factor: number) => {
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) return
    const i = (ny * width + nx) * 3
    errors[i] += dr * factor
    errors[i + 1] += dg * factor
    errors[i + 2] += db * factor
  }
  add(x + 1, y, 7 / 16)
  add(x - 1, y + 1, 3 / 16)
  add(x, y + 1, 5 / 16)
  add(x + 1, y + 1, 1 / 16)
}

function writeBmp8(
  indices: Uint8Array,
  width: number,
  height: number,
  palette: Rgb[],
): Blob {
  const paletteSize = palette.length
  const rowBytes = Math.ceil((width * 8) / 32) * 4
  const pixelDataSize = rowBytes * height
  const headerSize = 14 + 40 + paletteSize * 4
  const fileSize = headerSize + pixelDataSize
  const buffer = new ArrayBuffer(fileSize)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)

  view.setUint8(0, 0x42)
  view.setUint8(1, 0x4d)
  view.setUint32(2, fileSize, true)
  view.setUint32(6, 0, true)
  view.setUint32(10, headerSize, true)

  view.setUint32(14, 40, true)
  view.setInt32(18, width, true)
  view.setInt32(22, height, true)
  view.setUint16(26, 1, true)
  view.setUint16(28, 8, true)
  view.setUint32(30, 0, true)
  view.setUint32(34, pixelDataSize, true)

  let paletteOffset = 54
  for (let i = 0; i < paletteSize; i++) {
    bytes[paletteOffset] = palette[i].b
    bytes[paletteOffset + 1] = palette[i].g
    bytes[paletteOffset + 2] = palette[i].r
    bytes[paletteOffset + 3] = 0
    paletteOffset += 4
  }

  let offset = headerSize
  for (let y = height - 1; y >= 0; y--) {
    const rowStart = y * width
    for (let x = 0; x < width; x++) {
      bytes[offset + x] = indices[rowStart + x]
    }
    offset += rowBytes
  }

  return new Blob([buffer], { type: 'image/bmp' })
}

/** High-quality 8-bit BMP with median-cut palette + Floyd–Steinberg dithering */
export function encodeBmp8Dithered(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  maxColors: number,
): Blob {
  const colorCount = Math.max(16, Math.min(256, maxColors))
  const samples = sampleOpaqueRgb(rgba, 3)
  const palette = medianCutPalette(samples, colorCount)
  const indices = buildDitheredIndices(rgba, width, height, palette)
  return writeBmp8(indices, width, height, palette)
}

export function encodeBmp24(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Blob {
  const rowBytes = Math.ceil((width * 3) / 4) * 4
  const pixelDataSize = rowBytes * height
  const fileSize = 54 + pixelDataSize
  const buffer = new ArrayBuffer(fileSize)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)

  view.setUint8(0, 0x42)
  view.setUint8(1, 0x4d)
  view.setUint32(2, fileSize, true)
  view.setUint32(6, 0, true)
  view.setUint32(10, 54, true)

  view.setUint32(14, 40, true)
  view.setInt32(18, width, true)
  view.setInt32(22, height, true)
  view.setUint16(26, 1, true)
  view.setUint16(28, 24, true)
  view.setUint32(30, 0, true)
  view.setUint32(34, pixelDataSize, true)

  let offset = 54
  for (let y = height - 1; y >= 0; y--) {
    const rowStart = y * width
    for (let x = 0; x < width; x++) {
      const i = (rowStart + x) * 4
      const base = offset + x * 3
      bytes[base] = rgba[i + 2]
      bytes[base + 1] = rgba[i + 1]
      bytes[base + 2] = rgba[i]
    }
    offset += rowBytes
  }

  return new Blob([buffer], { type: 'image/bmp' })
}