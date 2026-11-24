import type { ReactNode } from 'react'
import { create } from 'zustand'

export type WindowSize = 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'full'
export type WindowState = 'open' | 'minimized'

export interface WindowInstance {
  id: string
  title: ReactNode
  icon?: ReactNode
  size: WindowSize
  state: WindowState
  /** Fill the screen height instead of sizing to content. */
  tall?: boolean
  dismissable: boolean
  closeOnBackdrop: boolean
  render: (ctx: WindowContext) => ReactNode
}

export interface WindowContext {
  id: string
  close: () => void
  minimize: () => void
}

export interface OpenWindowInput {
  /** Stable id — opening the same id again focuses the existing window. */
  id?: string
  title: ReactNode
  icon?: ReactNode
  size?: WindowSize
  /** Fill the screen height instead of sizing to content (forms whose content would otherwise scroll). */
  tall?: boolean
  dismissable?: boolean
  /** Whether a click on the dim area outside the window closes it (default false). X button and Esc follow `dismissable`. */
  closeOnBackdrop?: boolean
  /** Window body. Receives `{ close, minimize }` so it can dismiss itself. */
  render: (ctx: WindowContext) => ReactNode
}

interface WindowStore {
  windows: WindowInstance[]
  openWindow: (input: OpenWindowInput) => string
  closeWindow: (id: string) => void
  minimizeWindow: (id: string) => void
  restoreWindow: (id: string) => void
  closeAll: () => void
}

const genId = () => `w_${Math.random().toString(36).slice(2, 9)}`

export const useWindowStore = create<WindowStore>((set) => ({
  windows: [],
  openWindow: (input) => {
    const id = input.id ?? genId()
    set((s) => {
      const rest = s.windows.filter((w) => w.id !== id)
      const win: WindowInstance = {
        id,
        title: input.title,
        icon: input.icon,
        size: input.size ?? 'md',
        state: 'open',
        tall: input.tall ?? false,
        dismissable: input.dismissable ?? true,
        closeOnBackdrop: input.closeOnBackdrop ?? false,
        render: input.render,
      }
      return { windows: [...rest, win] }
    })
    return id
  },
  closeWindow: (id) => set((s) => ({ windows: s.windows.filter((w) => w.id !== id) })),
  minimizeWindow: (id) =>
    set((s) => ({ windows: s.windows.map((w) => (w.id === id ? { ...w, state: 'minimized' } : w)) })),
  restoreWindow: (id) =>
    set((s) => ({ windows: s.windows.map((w) => (w.id === id ? { ...w, state: 'open' } : w)) })),
  closeAll: () => set({ windows: [] }),
}))

/** Imperative helper — open a window from anywhere (event handlers, hooks). */
export const openWindow = (input: OpenWindowInput) => useWindowStore.getState().openWindow(input)
export const closeWindow = (id: string) => useWindowStore.getState().closeWindow(id)
