/**
 * 배포 전 수동·자동 검증용 샘플 파일 생성
 * 실행: npm run fixtures:generate
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import JSZip from 'jszip'
import { PDFDocument } from 'pdf-lib'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.resolve(__dirname, '../test-fixtures/samples')

const MANIFEST_PATH = path.join(OUT, 'manifest.json')

async function ensureDir(dir) {
  await fs.promises.mkdir(dir, { recursive: true })
}

/** 큰 PNG (Office/ZIP용) */
async function createLargeRasterPng(filePath) {
  const width = 1600
  const height = 1200
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#0d9488"/>
          <stop offset="50%" style="stop-color:#6366f1"/>
          <stop offset="100%" style="stop-color:#f59e0b"/>
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)"/>
      ${Array.from({ length: 40 }, (_, i) => {
        const x = (i * 97) % width
        const y = (i * 53) % height
        return `<circle cx="${x}" cy="${y}" r="${24 + (i % 8)}" fill="white" fill-opacity="0.12"/>`
      }).join('')}
      <text x="48" y="96" font-family="Arial" font-size="42" fill="white" opacity="0.9">File Press fixture</text>
    </svg>`
  await sharp(Buffer.from(svg)).png({ compressionLevel: 3 }).toFile(filePath)
}

async function createStandaloneImages(dir) {
  const photo = path.join(dir, '01-image-photo.jpg')
  const png = path.join(dir, '02-image-chart.png')
  const webp = path.join(dir, '03-image-icon.webp')

  await sharp(path.join(dir, '_temp_large.png'))
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(photo)

  await fs.promises.copyFile(path.join(dir, '_temp_large.png'), png)

  await sharp(path.join(dir, '_temp_large.png'))
    .webp({ quality: 90 })
    .toFile(webp)

  await fs.promises.unlink(path.join(dir, '_temp_large.png')).catch(() => {})
}

async function createPdfWithImage(dir, jpegBytes) {
  const pdfDoc = await PDFDocument.create()
  const jpg = await pdfDoc.embedJpg(jpegBytes)
  const page = pdfDoc.addPage([595, 842])
  const dims = jpg.scale(0.45)
  page.drawImage(jpg, {
    x: 48,
    y: 420,
    width: dims.width,
    height: dims.height,
  })
  page.drawText('File Press PDF fixture (1 embedded JPEG)', {
    x: 48,
    y: 380,
    size: 14,
  })
  const bytes = await pdfDoc.save()
  await fs.promises.writeFile(path.join(dir, '04-document-sample.pdf'), bytes)
}

async function zipOoxmlMedia(dir, fileName, mediaZipPath, pngBuffer) {
  const zip = new JSZip()
  zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types/>')
  zip.file(mediaZipPath, pngBuffer)
  const blob = await zip.generateAsync({ type: 'nodebuffer' })
  await fs.promises.writeFile(path.join(dir, fileName), blob)
}

async function createHwpx(dir, pngBuffer) {
  const zip = new JSZip()
  zip.file('mimetype', 'application/hwp+zip', { compression: 'STORE' })
  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="Contents/content.hpf" media-type="application/hwp+zip"/>
  </rootfiles>
</container>`,
  )
  zip.file('Contents/content.hpf', '<hpf/>')
  zip.file('BinData/embedded-photo.png', pngBuffer)
  const blob = await zip.generateAsync({ type: 'nodebuffer' })
  await fs.promises.writeFile(path.join(dir, '08-document-sample.hwpx'), blob)
}

function createLegacyHwp(dir) {
  const buf = Buffer.alloc(4096, 0)
  buf.write('\xD0\xCF\x11\xE0\xa1\xb1\x1a\xe1', 0)
  buf.write('File Press — 구형 HWP 시뮬레이션', 32, 'utf16le')
  fs.writeFileSync(path.join(dir, '09-legacy-not-supported.hwp'), buf)
}

function createUnsupported(dir) {
  fs.writeFileSync(
    path.join(dir, '10-unsupported-sample.txt'),
    '이 파일은 지원 형식이 아닙니다. 오류 안내가 나와야 합니다.\n',
  )
}

async function main() {
  console.log('Creating test fixtures in', OUT)
  await ensureDir(OUT)

  const largePng = path.join(OUT, '_temp_large.png')
  await createLargeRasterPng(largePng)
  const pngBuffer = await fs.promises.readFile(largePng)
  const jpegForPdf = await sharp(pngBuffer).jpeg({ quality: 88 }).toBuffer()

  await createStandaloneImages(OUT)
  await createPdfWithImage(OUT, jpegForPdf)

  await zipOoxmlMedia(OUT, '05-office-sample.xlsx', 'xl/media/image1.png', pngBuffer)
  await zipOoxmlMedia(OUT, '06-office-sample.docx', 'word/media/image1.png', pngBuffer)
  await zipOoxmlMedia(OUT, '07-office-sample.pptx', 'ppt/media/image1.png', pngBuffer)

  await createHwpx(OUT, pngBuffer)

  createLegacyHwp(OUT)
  createUnsupported(OUT)

  const files = (await fs.promises.readdir(OUT))
    .filter((f) => !f.startsWith('_') && f !== 'manifest.json')
    .sort()

  const manifest = []
  for (const name of files) {
    const stat = await fs.promises.stat(path.join(OUT, name))
    manifest.push({ name, bytes: stat.size })
  }
  await fs.promises.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2))

  console.log('\nGenerated files:')
  for (const { name, bytes } of manifest) {
    console.log(`  ${name.padEnd(32)} ${(bytes / 1024).toFixed(1)} KB`)
  }
  console.log('\n다음 단계:')
  console.log('  1) npm run dev → test-fixtures/samples 폴더 파일을 드래그')
  console.log('  2) npm run fixtures:verify → 자동 E2E 검증 (빌드+프리뷰)')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})