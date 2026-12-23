import { ShieldCheck } from 'lucide-react'

export function PrivacyNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-teal-200/70 bg-gradient-to-br from-teal-50/90 to-white px-4 py-3.5 text-sm text-teal-950 shadow-sm">
      <ShieldCheck
        className="mt-0.5 h-5 w-5 shrink-0 text-teal-600"
        aria-hidden
      />
      <p className="leading-relaxed">
        모든 파일은 <strong className="font-semibold">내 브라우저</strong>에서만
        처리되며 외부로 전송되지 않습니다.
      </p>
    </div>
  )
}