import fs from 'node:fs'
import {
  PDFArray,
  PDFBool,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
} from 'pdf-lib'

const pdfPath =
  process.argv[2] ??
  'c:\\Users\\user\\Desktop\\SchoolUtil — 사용 설명서.pdf'

const bytes = new Uint8Array(fs.readFileSync(pdfPath))
const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })

function colorSpaceLabel(dict) {
  const cs = dict.lookup(PDFName.of('ColorSpace'))
  if (cs instanceof PDFName) return cs.asString()
  if (cs instanceof PDFArray) {
    const first = cs.get(0)
    if (first instanceof PDFName) return first.asString()
  }
  return '(none)'
}

function filterLabel(dict) {
  const f = dict.lookup(PDFName.of('Filter'))
  if (f instanceof PDFName) return f.asString()
  if (f instanceof PDFArray) {
    return f.asArray().map((x) => (x instanceof PDFName ? x.asString() : '?')).join(',')
  }
  return '(none)'
}

function maskKind(dict) {
  const m = dict.lookup(PDFName.of('Mask'))
  if (!m) return 'none'
  if (m instanceof PDFArray) return `array(${m.size()})`
  if (m instanceof PDFRef) return 'ref'
  if (m instanceof PDFRawStream) return 'stream'
  return m.constructor?.name ?? 'other'
}

let images = 0
let supported = 0
const reasons = new Map()

for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
  if (!(obj instanceof PDFRawStream)) continue
  const dict = obj.dict
  if (dict.lookup(PDFName.of('Subtype')) !== PDFName.of('Image')) continue
  images++
  const w = dict.lookup(PDFName.of('Width'), PDFNumber)?.asNumber()
  const h = dict.lookup(PDFName.of('Height'), PDFNumber)?.asNumber()
  const imagemask = dict.lookup(PDFName.of('ImageMask')) === PDFBool.True
  const smask = !!dict.lookup(PDFName.of('SMask'))
  const cs = colorSpaceLabel(dict)
  const flt = filterLabel(dict)
  const mk = maskKind(dict)
  const size = obj.getContentsSize()

  let ok = true
  let why = ''
  if (imagemask) {
    ok = false
    why = 'ImageMask'
  } else if (smask) {
    ok = false
    why = 'SMask'
  } else if (cs.includes('DeviceCMYK') || cs === 'Indexed') {
    ok = false
    why = `cs:${cs}`
  } else if (flt.includes('JPX') || flt.includes('JBIG2')) {
    ok = false
    why = `filter:${flt}`
  }

  if (ok) supported++
  else reasons.set(why, (reasons.get(why) ?? 0) + 1)

  if (images <= 12) {
    console.log(
      `${ref} ${w}x${h} cs=${cs} filter=${flt} mask=${mk} size=${size} ok=${ok}`,
    )
  }
}

console.log('---')
console.log('file', pdfPath)
console.log('total Image streams', images)
console.log('would process', supported)
console.log('skip reasons', Object.fromEntries(reasons))