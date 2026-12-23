import { LockKeyhole } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import {
  isAccessGranted,
  isAccessLockEnabled,
  verifyAndStoreAccess,
} from '../utils/accessPin'

interface AccessGateProps {
  children: ReactNode
}

export function AccessGate({ children }: AccessGateProps) {
  const lockEnabled = isAccessLockEnabled()
  const [ready, setReady] = useState(!lockEnabled)
  const [unlocked, setUnlocked] = useState(!lockEnabled)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!lockEnabled) return
    let cancelled = false
    void isAccessGranted().then((ok) => {
      if (cancelled) return
      setUnlocked(ok)
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [lockEnabled])

  const submit = useCallback(async () => {
    if (!/^\d{4,6}$/.test(pin)) {
      setError('4~6자리 숫자를 입력해 주세요.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const ok = await verifyAndStoreAccess(pin)
      if (ok) {
        setUnlocked(true)
        setPin('')
      } else {
        setError('입장 코드가 올바르지 않습니다.')
      }
    } finally {
      setSubmitting(false)
    }
  }, [pin])

  if (!lockEnabled) {
    return <>{children}</>
  }

  if (!ready) {
    return (
      <div className="flex min-h-svh items-center justify-center px-4">
        <p className="text-sm text-slate-500">불러오는 중…</p>
      </div>
    )
  }

  if (unlocked) {
    return <>{children}</>
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-4 py-12">
      <div className="glass-panel w-full max-w-sm rounded-3xl p-8 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
          <LockKeyhole className="h-7 w-7" aria-hidden />
        </div>
        <h1 className="text-xl font-bold text-slate-900">입장 코드</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          지인 전용 페이지입니다. 공유받은 4~6자리 코드를 입력하세요.
        </p>
        <form
          className="mt-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <input
            type="password"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
              setError(null)
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-center text-lg font-semibold tracking-[0.35em] text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/30"
            placeholder="••••"
            aria-label="입장 코드"
          />
          {error && (
            <p className="text-sm font-medium text-red-600" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting || pin.length < 4}
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? '확인 중…' : '입장하기'}
          </button>
        </form>
      </div>
    </div>
  )
}