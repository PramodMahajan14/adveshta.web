import type { ReactNode } from 'react'
import { create } from 'zustand'

export interface ConfirmConfig {
  title: ReactNode
  message?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'warning' | 'success'
  /** Async — the dialog shows a spinner until it resolves, then closes. */
  onConfirm: () => void | Promise<void>
  onCancel?: () => void
}

interface ConfirmStore {
  config: ConfirmConfig | null
  isOpen: boolean
  openConfirm: (config: ConfirmConfig) => void
  closeConfirm: () => void
}

export const useConfirmStore = create<ConfirmStore>((set) => ({
  config: null,
  isOpen: false,
  openConfirm: (config) => set({ config, isOpen: true }),
  closeConfirm: () => set({ isOpen: false }),
}))

/** Open a confirm dialog from anywhere. */
export const confirm = (config: ConfirmConfig) => useConfirmStore.getState().openConfirm(config)
