import { useEffect } from 'react'
import { Minus, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Portal, useScrollLock } from '@/components/ui/Portal'
import {
  useWindowStore,
  type WindowInstance,
  type WindowSize,
} from '@/store/useWindowStore'

const sizeClass: Record<WindowSize, string> = {
  sm: 'max-w-[420px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[760px]',
  xl: 'max-w-[1000px]',
  xxl: 'max-w-[1200px]',
  /** Master/detail workspaces: almost the whole screen, with a fixed height on desktop so panes scroll on their own. */
  full: 'max-w-[calc(100vw-1.5rem)] sm:max-w-[calc(100vw-3rem)] lg:max-w-[calc(100vw-4rem)] lg:h-[calc(93vh-1.5rem)]',
}

const BASE_Z = 300
const STACK_GAP = 10

/** Renders the stacked window layer + minimized dock. Mount once in AppLayout. */
export function WindowHost() {
  const windows = useWindowStore((s) => s.windows)
  const open = windows.filter((w) => w.state === 'open')
  const minimized = windows.filter((w) => w.state === 'minimized')

  useScrollLock(open.length > 0)

  return (
    <>
      {open.map((win, i) => (
        <WindowFrame key={win.id} win={win} depth={i} isTop={i === open.length - 1} />
      ))}
      {minimized.length > 0 && <MinimizedDock windows={minimized} />}
    </>
  )
}

function WindowFrame({ win, depth, isTop }: { win: WindowInstance; depth: number; isTop: boolean }) {
  const { closeWindow, minimizeWindow } = useWindowStore()
  const z = BASE_Z + depth * STACK_GAP

  useEffect(() => {
    if (!isTop) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && win.dismissable) closeWindow(win.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isTop, win.dismissable, win.id, closeWindow])

  return (
    <Portal>
      <div
        className={cn(
          'fixed inset-0 flex items-start justify-center overflow-y-auto p-6 bg-scrim backdrop-blur-[2px]',
          win.tall ? 'pt-[2vh]' : 'pt-[7vh]',
        )}
        style={{ zIndex: z }}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && win.dismissable && win.closeOnBackdrop) closeWindow(win.id)
        }}
      >
        <div
          role="dialog"
          aria-modal
          className={cn(
            'w-full bg-surface rounded-lg shadow-lg flex flex-col max-h-[calc(93vh-1.5rem)] overflow-hidden animate-[window-in_.14s_ease]',
            win.tall && 'h-[calc(96vh-1.5rem)] max-h-[calc(96vh-1.5rem)] transition-[height] duration-200',
            sizeClass[win.size],
          )}
        >
          <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-line shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 [&_svg]:size-[18px] [&_svg]:text-fg-subtle">
              {win.icon}
              <h3 className="m-0 text-[15px] font-bold truncate">{win.title}</h3>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                aria-label="Minimize"
                onClick={() => minimizeWindow(win.id)}
                className="size-8 rounded-sm flex items-center justify-center text-fg-subtle hover:bg-sunken hover:text-fg transition-colors"
              >
                <Minus className="size-4" />
              </button>
              {win.dismissable && (
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => closeWindow(win.id)}
                  className="size-8 rounded-sm flex items-center justify-center text-fg-subtle hover:bg-sunken hover:text-fg transition-colors"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
            {win.render({
              id: win.id,
              close: () => closeWindow(win.id),
              minimize: () => minimizeWindow(win.id),
            })}
          </div>
        </div>
      </div>
    </Portal>
  )
}

function MinimizedDock({ windows }: { windows: WindowInstance[] }) {
  const { restoreWindow, closeWindow } = useWindowStore()
  return (
    <Portal>
      <div className="fixed bottom-3 right-3 z-[400] flex flex-col gap-2">
        {windows.map((w) => (
          <div
            key={w.id}
            className="flex items-center gap-2 bg-surface border border-line shadow-lg rounded-md pl-3 pr-1.5 py-2 text-[12.5px] font-semibold"
          >
            <button
              type="button"
              onClick={() => restoreWindow(w.id)}
              className="max-w-[180px] truncate hover:text-brand-600"
            >
              {w.title}
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={() => closeWindow(w.id)}
              className="size-6 rounded flex items-center justify-center text-fg-subtle hover:bg-sunken hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </Portal>
  )
}
