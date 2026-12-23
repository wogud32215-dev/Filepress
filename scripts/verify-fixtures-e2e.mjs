/**
 * 빌드된 앱에서 샘플 파일 압축 E2E 검증 (Playwright)
 * 실행: npm run fixtures:verify
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const SAMPLES = path.join(ROOT, 'test-fixtures/samples')
const PREVIEW_PORT = 4174
const PREVIEW_URL = `http://localhost:${PREVIEW_PORT}`

function runNpmScript(script) {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  return new Promise((resolve, reject) => {
    const child = spawn(npm, ['run', script], {
      cwd: ROOT,
      stdio: 'inherit',
      shell: false,
    })
    child.on('error', reject)
    child.on('exit', (code) =>
      code === 0 ? resolve() : reject(new Error(`npm run ${script} exited ${code}`)),
    )
  })
}

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  throw new Error(`Server not ready: ${url}`)
}

function listCompressibleSamples() {
  if (!fs.existsSync(SAMPLES)) {
    throw new Error(
      `샘플 없음: ${SAMPLES}\n먼저 npm run fixtures:generate 를 실행하세요.`,
    )
  }
  return fs
    .readdirSync(SAMPLES)
    .filter((f) => /^\d{2}-/.test(f))
    .filter((f) => !f.includes('legacy') && !f.includes('unsupported'))
    .map((f) => path.join(SAMPLES, f))
}

function listErrorSamples() {
  return fs
    .readdirSync(SAMPLES)
    .filter((f) => f.includes('legacy') || f.includes('unsupported'))
    .map((f) => path.join(SAMPLES, f))
}

async function runBatch(page, filePaths, label) {
  const results = []
  await page.goto(PREVIEW_URL)
  await page.getByRole('button', { name: '목록 비우기' }).click().catch(() => {})
  await page.waitForTimeout(300)

  const input = page.locator('input[type="file"]')
  await input.setInputFiles(filePaths)

  await page.getByRole('button', { name: '전체 압축 시작' }).click()

  const deadline = Date.now() + 180_000
  while (Date.now() < deadline) {
    const compressing = await page.getByText('압축 중').count()
    const pending = await page.getByText('대기', { exact: true }).count()
    if (compressing === 0 && pending === 0) break
    await page.waitForTimeout(500)
  }

  for (const filePath of filePaths) {
    const base = path.basename(filePath)
    const card = page.locator('article').filter({ hasText: base })
    const text = (await card.textContent()) ?? ''
    const origMatch = text.match(/([\d.]+\s*(?:KB|MB|GB|B))\s*→/)
    const newMatch = text.match(/→\s*([\d.]+\s*(?:KB|MB|GB|B))/)
    const optimized = text.includes('이미 최적화됨')
    const error = text.includes('오류')
    results.push({
      file: base,
      label,
      ok: !error,
      optimized,
      snippet: text.replace(/\s+/g, ' ').slice(0, 120),
      orig: origMatch?.[1],
      compressed: newMatch?.[1],
    })
  }
  return results
}

async function runErrorExpectation(page, filePath) {
  await page.goto(PREVIEW_URL)
  await page.getByRole('button', { name: '목록 비우기' }).click().catch(() => {})
  await page.waitForTimeout(200)
  await page.locator('input[type="file"]').setInputFiles(filePath)
  await page.waitForTimeout(400)
  const base = path.basename(filePath)
  const card = page.locator('article').filter({ hasText: base })
  const text = (await card.textContent()) ?? ''
  const hasError = text.includes('오류')
  return { file: base, ok: hasError, snippet: text.replace(/\s+/g, ' ').slice(0, 100) }
}

async function main() {
  if (!fs.existsSync(path.join(ROOT, 'dist/index.html'))) {
    console.log('dist 없음 — npm run build 실행')
    await runNpmScript('build')
  }

  const viteCli = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')
  const preview = spawn(
    process.execPath,
    [
      viteCli,
      'preview',
      '--port',
      String(PREVIEW_PORT),
      '--strictPort',
      '--bypass-lock',
    ],
    { cwd: ROOT, stdio: 'pipe' },
  )
  preview.stdout.on('data', (chunk) => process.stdout.write(chunk))
  preview.stderr.on('data', (chunk) => process.stderr.write(chunk))

  try {
    await waitForServer(PREVIEW_URL)
    console.log('Preview ready:', PREVIEW_URL)

    const browser = await chromium.launch()
    const page = await browser.newPage()

    const compressible = listCompressibleSamples()
    const errors = listErrorSamples()
    const allResults = []

    console.log('\n— 압축 가능 샘플 일괄 검증 —')
    allResults.push(...(await runBatch(page, compressible, 'compress')))

    console.log('\n— 오류 안내 샘플 —')
    for (const p of errors) {
      allResults.push(await runErrorExpectation(page, p))
    }

    await browser.close()

    console.log('\n=== 결과 요약 ===\n')
    let fail = 0
    for (const r of allResults) {
      const status = r.ok ? 'PASS' : 'FAIL'
      if (!r.ok) fail += 1
      console.log(`${status}  ${r.file}`)
      if (r.orig && r.compressed) {
        console.log(`      ${r.orig} → ${r.compressed}${r.optimized ? ' (이미 최적화)' : ''}`)
      } else if (r.snippet) {
        console.log(`      ${r.snippet}`)
      }
    }

    if (fail > 0) {
      console.log(`\n${fail}건 실패`)
      process.exitCode = 1
    } else {
      console.log('\n모든 검증 통과')
    }
  } finally {
    preview.kill('SIGTERM')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})