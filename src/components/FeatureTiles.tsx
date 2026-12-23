import { FileStack, Image, Lock } from 'lucide-react'

const tiles = [
  {
    icon: Image,
    title: '이미지',
    desc: 'JPG · PNG · WebP',
    tone: 'from-violet-500/15 to-violet-500/5 text-violet-700',
  },
  {
    icon: FileStack,
    title: '문서 & PDF',
    desc: 'XLSX · PPTX · DOCX · HWPX',
    tone: 'from-teal-500/15 to-teal-500/5 text-teal-800',
  },
  {
    icon: Lock,
    title: '로컬 처리',
    desc: '서버 전송 없음',
    tone: 'from-slate-500/12 to-slate-500/5 text-slate-700',
  },
] as const

export function FeatureTiles() {
  return (
    <ul className="grid gap-3 sm:grid-cols-3">
      {tiles.map((tile) => (
        <li
          key={tile.title}
          className="group rounded-2xl border border-white/80 bg-white/60 p-4 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700/60 dark:bg-slate-900/50 dark:hover:border-slate-600/80"
        >
          <div
            className={`mb-3 inline-flex rounded-xl bg-gradient-to-br p-2.5 ${tile.tone}`}
          >
            <tile.icon className="h-5 w-5" aria-hidden />
          </div>
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {tile.title}
          </p>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {tile.desc}
          </p>
        </li>
      ))}
    </ul>
  )
}