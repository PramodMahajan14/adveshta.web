import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { IconButton } from './IconButton'
import { Portal, useScrollLock } from './Portal'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | 'screen'
  children: ReactNode
  footer?: ReactNode
  /** Extra content next to the title (e.g. a wizard step trail). */
  headerExtra?: ReactNode
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-[380px]',
  md: 'max-w-[520px]',
  lg: 'max-w-[760px]',
  xl: 'max-w-[1240px]',
  '2xl': 'max-w-[1440px]',
  '3xl': 'max-w-[1600px]',
  /** 90% of the screen width, whatever the screen: `--app-vw` is the real screen width (it undoes the app zoom). */
  screen: 'max-w-[calc(var(--app-vw)*9)]',
}

export function Modal({ open, onClose, title, size = 'md', children, footer, headerExtra }: ModalProps) {
  useScrollLock(open)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <Portal>
      <div
        className="fixed inset-0 z-300 flex items-center justify-center p-6 bg-scrim backdrop-blur-[2px]"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <div
          role="dialog"
          aria-modal
          className={cn(
            'w-full bg-surface rounded-lg shadow-lg flex flex-col max-h-[88vh] overflow-hidden',
            SIZE_CLASSES[size],
          )}
        >
          {(title || headerExtra) && (
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line shrink-0">
              <div className="flex-1 min-w-0">
                {title && <h3 className="m-0 text-[15px] font-bold">{title}</h3>}
                {headerExtra}
              </div>
              <IconButton aria-label="Close" size="sm" icon={<X />} onClick={onClose} />
            </div>
          )}
          <div className="flex-1 min-h-0 p-5 overflow-y-auto">{children}</div>
          {footer && (
            <div className="flex justify-end gap-2.5 px-5 py-3.5 border-t border-line shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    </Portal>
  )
}
