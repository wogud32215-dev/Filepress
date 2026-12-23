import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'

const pdfPath =
  process.argv[2] ??
  path.join('c:', 'Users', 'user', 'Desktop', 'SchoolUtil — 사용 설명서.pdf')
const pdfBytes = fs.readFileSync(pdfPath)

const browser = await chromium.launch()
const page = await browser.newPage()

page.on('console', (msg) => console.log('[page]', msg.text()))
page.on('pageerror', (err) => console.error('[pageerror]', err.message))

await page.goto('about:blank')
await page.addScriptTag({
  url: 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
})

const result = await page.evaluate(async ({ pdfArray }) => {
  const PDFLib = globalThis.PDFLib
  if (!PDFLib) throw new Error('PDFLib missing')
  const logs = []
  const pdfBytes = new Uint8Array(pdfArray)

  function filterChainIncludes(dict, name) {
    const PDFName = PDFLib.PDFName
    const filter = dict.lookup(PDFName.of('Filter'))
    if (filter instanceof PDFLib.PDFName) return filter.asString() === name
    if (filter instanceof PDFLib.PDFArray) {
      for (let i = 0; i < filter.size(); i++) {
        const entry = filter.get(i)
        if (entry instanceof PDFLib.PDFName && entry.asString() === name)
          return true
      }
    }
    return false
  }

  const { PDFDocument, PDFName, PDFBool, JpegEmbedder } = PDFLib

  const pdfDoc = await PDFDocument.load(pdfBytes, {
    ignoreEncryption: true,
    updateMetadata: false,
  })

  let total = 0
  let opened = 0
  let smaller = 0
  let replaced = 0

  for (const [ref, obj] of pdfDoc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFLib.PDFRawStream)) continue
    const dict = obj.dict
    if (dict.lookup(PDFName.of('Subtype')) !== PDFName.of('Image')) continue
    if (dict.lookup(PDFName.of('ImageMask')) === PDFBool.True) continue
    if (dict.lookup(PDFName.of('SMask'))) continue
    if (filterChainIncludes(dict, 'JPXDecode')) continue

    total++
    const w = dict.lookup(PDFName.of('Width'), PDFLib.PDFNumber)?.asNumber()
    const h = dict.lookup(PDFName.of('Height'), PDFLib.PDFNumber)?.asNumber()
    const streamSize = obj.getContentsSize()

    try {
      let bytes = obj.getContents()
      if (filterChainIncludes(dict, 'DCTDecode')) {
        const blob = new Blob([bytes.slice()], { type: 'image/jpeg' })
        const bmp = await createImageBitmap(blob)
        opened++
        const canvas = new OffscreenCanvas(
          Math.min(w, 1280),
          Math.max(1, Math.round((h * Math.min(w, 1280)) / w)),
        )
        const ctx = canvas.getContext('2d')
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
        bmp.close()
        const out = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.65 })
        const jpeg = new Uint8Array(await out.arrayBuffer())
        if (jpeg.byteLength < streamSize) smaller++
        logs.push(
          `ref ${ref} ${w}x${h} stream=${streamSize} jpeg=${jpeg.byteLength}`,
        )
        if (jpeg.byteLength < streamSize) {
          const embedder = await JpegEmbedder.for(jpeg)
          await embedder.embedIntoContext(pdfDoc.context, ref)
          replaced++
        }
      }
    } catch (e) {
      logs.push(`ref ${ref} ERR ${e.message}`)
    }
  }

  const saved = await pdfDoc.save({ useObjectStreams: true, addDefaultPage: false })
  return {
    total,
    opened,
    smaller,
    replaced,
    inSize: pdfBytes.byteLength,
    outSize: saved.byteLength,
    logs,
  }
}, { pdfArray: [...pdfBytes] })

console.log(JSON.stringify(result, null, 2))
await browser.close()