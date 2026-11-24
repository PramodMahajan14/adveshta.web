import { toast as sonner } from 'sonner'

/**
 * Thin wrapper over sonner so call-sites (and the ported axios interceptors)
 * use one stable API: toast.success / error / info / message.
 */
export const toast = {
  success: (message: string) => sonner.success(message),
  error: (message: string) => sonner.error(message),
  info: (message: string) => sonner.info(message),
  message: (message: string) => sonner.message(message),
  promise: sonner.promise,
}

/** Matches the old `showToast(message, type)` signature for ported code. */
export function showToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
  toast[type](message)
}
