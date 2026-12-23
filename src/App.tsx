import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { AppTabBar, type AppTab } from './components/AppTabBar'
import { CompressView } from './views/CompressView'
import { PdfMergeView } from './views/PdfMergeView'
import { PdfPagesView } from './views/PdfPagesView'

export default function App() {
  const [tab, setTab] = useState<AppTab>('compress')

  const subtitle =
    tab === 'compress'
      ? '이미지·PDF·Office 문서 용량을 줄여 공유와 업로드를 더 가볍게.'
      : tab === 'merge'
        ? '여러 PDF를 순서대로 합치고, 페이지 수를 미리 확인합니다.'
        : '썸네일로 페이지를 보며 회전·삭제·순서 변경·추출·나누기를 합니다.'

  return (
    <div className="relative pb-20 pt-[max(0px,env(safe-area-inset-top))] sm:pb-16">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-white/40 to-transparent"
        aria-hidden
      />

      <header className="relative mx-auto max-w-5xl px-4 pt-12 pb-6 text-center sm:px-6 sm:pt-16 sm:pb-8">
        <div className="mx-auto flex max-w-2xl flex-col items-center">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-semibold text-teal-800 shadow-sm backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" aria-hidden />
            브라우저에서만 동작 · 설치 불필요
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            File{' '}
            <span className="bg-gradient-to-r from-teal-600 to-violet-600 bg-clip-text text-transparent">
              Editor
            </span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            {subtitle}
            <br />
            모든 처리는 이 기기 안에서만 이루어집니다.
          </p>
          <div className="mt-8 w-full">
            <AppTabBar active={tab} onChange={setTab} />
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
        {tab === 'compress' && <CompressView />}
        {tab === 'merge' && <PdfMergeView />}
        {tab === 'pages' && <PdfPagesView />}
      </main>

      <footer className="mx-auto mt-12 max-w-5xl px-4 text-center text-xs text-slate-500 sm:px-6">
        File Editor — 파일은 서버로 업로드되지 않습니다
      </footer>
    </div>
  )
}