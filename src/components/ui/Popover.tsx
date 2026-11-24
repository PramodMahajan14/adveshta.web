import {
  cloneElement,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/cn'
import { useDisclosure } from '@/lib/hooks/useDisclosure'
import { useOnClickOutside } from '@/lib/hooks/useOnClickOutside'
import { Portal } from './Portal'
import { viewportSize, zoomedRect } from '@/lib/zoom'

export interface PopoverProps {
  /** Element that opens the popover on click. Must accept an onClick prop. */
  trigger: ReactElement<{ onClick?: (e: React.MouseEvent) => void }>
  /** Fully custom content — no menu/list styling is imposed, unlike DropdownMenu. */
  children: ReactNode
  align?: 'start' | 'end'
  /** Overrides the panel's own classes (background, radius, padding, width, max-height, …). */
  className?: string
  /** Controlled open state; omit to manage internally via the trigger's onClick. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Gap between trigger and panel, in px. */
  offset?: number
  closeOnClickOutside?: boolean
  /** Classes for the trigger's wrapper (default `relative inline-block`); pass `relative block w-full` for a full-width trigger. */
  anchorClassName?: string
}

interface PopoverPos {
  top?: number
  bottom?: number
  left?: number
  right?: number
}

const ESTIMATED_HEIGHT = 200

/** A trigger inside a table/grid cell can sit right at the viewport edge — a
 *  plain `absolute` panel would be clipped by the cell/table's own overflow.
 *  Position via Portal + fixed coordinates instead (same escape-hatch as
 *  DropdownMenu/Select/DatePicker). Unlike DropdownMenu this never needs to
 *  know the panel's width up front: align="end" anchors by `right`, not a
 *  pre-measured `left`, so content can size itself freely. A ResizeObserver
 *  on the rendered panel refines the vertical flip once its real height is
 *  known (the first paint uses ESTIMATED_HEIGHT as a guess). */
function usePopoverPosition(
  anchorRef: React.RefObject<HTMLElement | null>,
  panelRef: React.RefObject<HTMLElement | null>,
  open: boolean,
  align: 'start' | 'end',
  offset: number,
) {
  const [pos, setPos] = useState<PopoverPos | null>(null)

  const recompute = useCallback(() => {
    const el = anchorRef.current
    if (!el) return
    const r = zoomedRect(el)
    const vp = viewportSize()
    const panelHeight = panelRef.current?.offsetHeight ?? ESTIMATED_HEIGHT
    const spaceBelow = vp.height - r.bottom
    const above = spaceBelow < panelHeight && r.top > spaceBelow

    const next: PopoverPos = above
      ? { bottom: vp.height - r.top + offset }
      : { top: r.bottom + offset }

    if (align === 'end') next.right = vp.width - r.right
    else next.left = r.left

    setPos(next)
  }, [anchorRef, panelRef, align, offset])

  useLayoutEffect(() => {
    if (!open) {
      setPos(null)
      return
    }
    recompute()
    window.addEventListener('scroll', recompute, true)
    window.addEventListener('resize', recompute)
    return () => {
      window.removeEventListener('scroll', recompute, true)
      window.removeEventListener('resize', recompute)
    }
  }, [open, recompute])

  useLayoutEffect(() => {
    if (!open || !panelRef.current) return
    const observer = new ResizeObserver(recompute)
    observer.observe(panelRef.current)
    return () => observer.disconnect()
  }, [open, panelRef, recompute])

  return pos
}

/**
 * Generic floating panel for arbitrary content (lists, forms, previews, …).
 * Where DropdownMenu bakes in menu-item styling and a fixed width, Popover
 * imposes nothing beyond positioning — pass any `children` and style the
 * panel entirely via `className`.
 */
export function Popover({
  trigger,
  children,
  align = 'start',
  className,
  open: controlledOpen,
  onOpenChange,
  offset = 8,
  closeOnClickOutside = true,
  anchorClassName = 'relative inline-block',
}: PopoverProps) {
  const { isOpen: uncontrolledOpen, toggle, close: closeUncontrolled } = useDisclosure()
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen
  const close = useCallback(() => {
    if (isControlled) onOpenChange?.(false)
    else closeUncontrolled()
  }, [isControlled, onOpenChange, closeUncontrolled])

  const anchorRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const pos = usePopoverPosition(anchorRef, panelRef, isOpen, align, offset)
  useOnClickOutside([anchorRef, panelRef], close, isOpen && closeOnClickOutside)

  const triggerEl = cloneElement(trigger, {
    onClick: (e: React.MouseEvent) => {
      trigger.props.onClick?.(e)
      if (isControlled) onOpenChange?.(!isOpen)
      else toggle()
    },
  })

  return (
    <div ref={anchorRef} className={anchorClassName}>
      {triggerEl}
      {isOpen && (
        <Portal>
          <div
            ref={panelRef}
            role="dialog"
            className={cn('fixed z-[500] rounded-md bg-surface border border-line shadow-lg', className)}
            style={{
              top: pos?.top,
              bottom: pos?.bottom,
              left: pos?.left,
              right: pos?.right,
              visibility: pos ? 'visible' : 'hidden',
            }}
          >
            {children}
          </div>
        </Portal>
      )}
    </div>
  )
}
