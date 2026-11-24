import { useCallback, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'
import { zoomedRect } from '@/lib/zoom'

const GAP = 6

/** Lightweight tooltip. Rendered in a body portal with fixed positioning so
 *  it is never clipped by an `overflow` container (grid scroll areas, cards,
 *  modals) or hidden behind a sticky header. Flips below when there is no
 *  room above. */
export function Tooltip({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [pos, setPos] = useState<{ x: number; y: number; below: boolean } | null>(null)

  const show = useCallback(() => {
    const el = anchorRef.current
    if (!el) return
    const r = zoomedRect(el)
    const below = r.top < 40
    setPos({ x: r.left + r.width / 2, y: below ? r.bottom + GAP : r.top - GAP, below })
  }, [])
  const hide = useCallback(() => setPos(null), [])

  return (
    <span
      ref={anchorRef}
      className={cn('relative inline-flex', className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onClick={hide}
    >
      {children}
      {pos &&
        createPortal(
          <span
            role="tooltip"
            style={{
              position: 'fixed',
              left: pos.x,
              top: pos.y,
              transform: pos.below ? 'translateX(-50%)' : 'translate(-50%, -100%)',
              zIndex: 10000,
              pointerEvents: 'none',
            }}
            className="px-2 py-1 rounded-md bg-ink-900 text-white text-[11px] font-semibold whitespace-nowrap"
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  )
}
