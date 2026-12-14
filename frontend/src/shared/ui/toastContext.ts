import { createContext, useContext } from 'react'

export type ToastType = 'success' | 'error' | 'info'

export type ToastContextValue = {
  showToast: (message: string, type?: ToastType) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast debe utilizarse dentro de ToastProvider.')
  }
  return context
}
