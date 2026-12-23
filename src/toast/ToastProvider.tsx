import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { Toaster } from '../components/Toaster'
import { ToastContext } from './toastContext'
import type { ToastItem, ToastVariant } from './types'

interface ToastInput {
  title: string
  description?: string
  variant?: ToastVariant
  durationMs?: number
}

const DEFAULT_DURATION = 4200

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    ({
      title,
      description,
      variant = 'info',
      durationMs = DEFAULT_DURATION,
    }: ToastInput) => {
      const id = crypto.randomUUID()
      const item: ToastItem = { id, title, description, variant }
      setToasts((prev) => [...prev.slice(-4), item])
      const timer = setTimeout(() => dismiss(id), durationMs)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  const success = useCallback(
    (title: string, description?: string) =>
      push({ title, description, variant: 'success' }),
    [push],
  )

  const error = useCallback(
    (title: string, description?: string) =>
      push({ title, description, variant: 'error' }),
    [push],
  )

  const info = useCallback(
    (title: string, description?: string) =>
      push({ title, description, variant: 'info' }),
    [push],
  )

  const value = useMemo(
    () => ({ push, success, error, info }),
    [push, success, error, info],
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toaster toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}