import { createContext } from 'react'

export interface ToastContextValue {
  push: (input: {
    title: string
    description?: string
    variant?: 'success' | 'error' | 'info'
    durationMs?: number
  }) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)