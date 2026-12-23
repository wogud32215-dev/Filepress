import {
  PDFArray,
  PDFContext,
  PDFName,
  PDFNumber,
  PDFRawStream,
  type PDFDict,
  type PDFObject,
} from 'pdf-lib'

/** pdf-lib returns names like `/DeviceRGB`; compare without the leading slash. */
export function barePdfName(name: PDFName): string {
  const s = name.asString()
  return s.charCodeAt(0) === 47 ? s.slice(1) : s
}

function nameAsString(value: PDFObject | undefined): string | undefined {
  if (value instanceof PDFName) return barePdfName(value)
  return undefined
}

export function colorSpaceLabel(dict: PDFDict): string | undefined {
  const cs = dict.lookup(PDFName.of('ColorSpace'))
  const direct = nameAsString(cs)
  if (direct) return direct
  if (cs instanceof PDFArray) {
    return nameAsString(cs.get(0))
  }
  return undefined
}

function lookupIccProfileStream(
  dict: PDFDict,
  context: PDFContext,
): PDFRawStream | null {
  const cs = dict.lookup(PDFName.of('ColorSpace'))
  if (!(cs instanceof PDFArray)) return null
  if (nameAsString(cs.get(0)) !== 'ICCBased') return null
  const profileRef = cs.get(1)
  const profile = context.lookup(profileRef)
  if (profile instanceof PDFRawStream) return profile
  return null
}

function iccProfileTag(profile: Uint8Array): string | null {
  if (profile.length < 20) return null
  return String.fromCharCode(
    profile[16],
    profile[17],
    profile[18],
    profile[19],
  )
    .replace(/\0/g, '')
    .trim()
}

/** 1 = gray, 3 = rgb — CMYK and unknown profiles return null (skip). */
export function iccSampleComponents(
  dict: PDFDict,
  context: PDFContext,
): 1 | 3 | null {
  const profileStream = lookupIccProfileStream(dict, context)
  if (!profileStream) return null
  const tag = iccProfileTag(profileStream.getContents())
  if (!tag) return null
  const upper = tag.toUpperCase()
  if (upper.includes('CMYK')) return null
  if (upper.includes('GRAY') || upper === 'GRAY') return 1
  if (upper.includes('RGB') || upper === 'RGB') return 3
  return null
}

export function isAllowedImageColorSpace(dict: PDFDict): boolean {
  const label = colorSpaceLabel(dict)
  if (!label) return true
  if (label === 'DeviceRGB' || label === 'DeviceGray') return true
  if (label === 'CalRGB' || label === 'CalGray') return true
  if (label === 'DeviceCMYK') return false
  if (
    label === 'Indexed' ||
    label === 'Separation' ||
    label === 'DeviceN' ||
    label === 'Pattern'
  ) {
    return false
  }
  if (label === 'ICCBased') {
    return true
  }
  return false
}

export function inferSampleComponents(
  decodedByteLength: number,
  width: number,
  height: number,
): 1 | 3 | null {
  const pixels = width * height
  if (decodedByteLength === pixels) return 1
  if (decodedByteLength === pixels * 3) return 3
  return null
}

export function rawSampleComponents(
  dict: PDFDict,
  context: PDFContext,
  decodedByteLength?: number,
  width?: number,
  height?: number,
): 1 | 3 | null {
  const label = colorSpaceLabel(dict)
  if (label === 'DeviceGray' || label === 'CalGray') return 1
  if (label === 'ICCBased') {
    if (
      decodedByteLength !== undefined &&
      width !== undefined &&
      height !== undefined
    ) {
      const inferred = inferSampleComponents(
        decodedByteLength,
        width,
        height,
      )
      if (inferred) return inferred
    }
    return iccSampleComponents(dict, context)
  }
  return 3
}

export function getNumber(dict: PDFDict, key: string): number | undefined {
  const value = dict.lookup(PDFName.of(key), PDFNumber)
  return value?.asNumber()
}