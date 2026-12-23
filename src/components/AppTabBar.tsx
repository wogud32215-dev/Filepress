export type AppTab = 'compress' | 'merge' | 'pages'

const TABS: { id: AppTab; label: string; detail?: string }[] = [
  { id: 'compress', label: '압축' },
  { id: 'merge', label: 'PDF 합치기' },
  {
    id: 'pages',
    label: 'PDF 편집',
    detail: '나누기·추출·회전',
  },
]

interface AppTabBarProps {
  active: AppTab
  onChange: (tab: AppTab) => void
}

export function AppTabBar({ active, onChange }: AppTabBarProps) {
  return (
    <nav
      className="mx-auto flex max-w-xl flex-wrap justify-center gap-1 rounded-2xl border border-white/80 bg-white/70 p-1 shadow-sm backdrop-blur-sm"
      aria-label="기능 선택"
    >
      {TABS.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={[
              'min-w-[6.5rem] flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition',
              selected
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
            ].join(' ')}
            aria-current={selected ? 'page' : undefined}
          >
            {tab.detail ? (
              <span className="flex flex-col leading-tight">
                <span>{tab.label}</span>
                <span
                  className={[
                    'text-[10px] font-medium',
                    selected ? 'text-slate-300' : 'text-slate-500',
                  ].join(' ')}
                >
                  {tab.detail} 등
                </span>
              </span>
            ) : (
              tab.label
            )}
          </button>
        )
      })}
    </nav>
  )
}