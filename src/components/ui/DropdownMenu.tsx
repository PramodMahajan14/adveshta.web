import {
  cloneElement,
  createContext,
  useContext,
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

interface MenuCtx {
  isOpen: boolean
  close: () => void
}
const Ctx = createContext<MenuCtx | null>(null)

export interface DropdownMenuProps {
  trigger: ReactElement<{ onClick?: (e: React.MouseEvent) => void }>
  children: ReactNode
  align?: 'start' | 'end'
  width?: 'compact' | 'default' | 'wide'
  className?: string
  /** Classes for the trigger's wrapper (default `inline-block`). Pass
   *  `block w-full` when the trigger should fill its container. */
  anchorClassName?: string
}

interface MenuPos {
  top: number
  left: number
  above: boolean
}

/** A trigger inside a table/grid cell can sit right at the viewport edge —
 *  a plain `absolute` popup would render partly or fully off-screen there
 *  (clipped by the cell/table's own overflow). Position via Portal + fixed
 *  coordinates instead, same escape-hatch as Select.tsx / DatePicker.tsx. */
function useMenuPosition(
  anchorRef: React.RefObject<HTMLElement | null>,
  open: boolean,
  width: number,
  align: 'start' | 'end',
) {
  const [pos, setPos] = useState<MenuPos | null>(null)

  useLayoutEffect(() => {
    if (!open) return
    const recompute = () => {
      const el = anchorRef.current
      if (!el) return
      const r = zoomedRect(el)
      const vp = viewportSize()
      const estimatedHeight = 260
      const spaceBelow = vp.height - r.bottom
      const above = spaceBelow < estimatedHeight && r.top > spaceBelow
      const rawLeft = align === 'end' ? r.right - width : r.left
      const left = Math.min(Math.max(8, rawLeft), vp.width - width - 8)
      setPos({ top: above ? r.top - 8 : r.bottom + 8, left, above })
    }
    recompute()
    window.addEventListener('scroll', recompute, true)
    window.addEventListener('resize', recompute)
    return () => {
      window.removeEventListener('scroll', recompute, true)
      window.removeEventListener('resize', recompute)
    }
  }, [anchorRef, open, width, align])

  return pos
}

export function DropdownMenu({
  trigger,
  children,
  align = 'end',
  width = 'default',
  className,
  anchorClassName,
}: DropdownMenuProps) {
  const { isOpen, toggle, close } = useDisclosure()
  const anchorRef = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  const menuWidth = width === 'wide' ? 320 : width === 'compact' ? 160 : 230
  const pos = useMenuPosition(anchorRef, isOpen, menuWidth, align)
  useOnClickOutside([anchorRef, popRef], close, isOpen)

  const triggerEl = cloneElement(trigger, {
    onClick: (e: React.MouseEvent) => {
      trigger.props.onClick?.(e)
      toggle()
    },
  })

  return (
    <div ref={anchorRef} className={cn('relative', anchorClassName ?? 'inline-block')}>
      {triggerEl}
      {isOpen && pos && (
        <Portal>
          <Ctx.Provider value={{ isOpen, close }}>
            <div
              ref={popRef}
              role="menu"
              className={cn(
                'fixed z-[500] rounded-md bg-surface border border-line shadow-lg p-1.5 max-h-[280px] overflow-y-auto',
                className,
              )}
              style={{
                top: pos.above ? undefined : pos.top,
                bottom: pos.above ? viewportSize().height - pos.top : undefined,
                left: pos.left,
                width: menuWidth,
              }}
            >
              {children}
            </div>
          </Ctx.Provider>
        </Portal>
      )}
    </div>
  )
}

export function MenuItem({
  icon,
  danger,
  onClick,
  children,
  className,
  closeOnClick = true,
  disabled = false,
  rightSlot,
}: {
  icon?: ReactNode
  danger?: boolean
  onClick?: () => void
  children: ReactNode
  className?: string
  closeOnClick?: boolean
  disabled?: boolean
  /** Extra content pinned to the right, e.g. a spinner or a check mark. */
  rightSlot?: ReactNode
}) {
  const ctx = useContext(Ctx)
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={() => {
        onClick?.()
        if (closeOnClick) ctx?.close()
      }}
      className={cn(
        'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[7px] text-[12.8px] font-medium transition-colors [&_svg]:size-4',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        danger ? 'text-danger hover:bg-danger-soft' : 'text-fg-muted hover:bg-sunken hover:text-fg',
        className,
      )}
    >
      {icon}
      <div className="flex-1 min-w-0 truncate text-start">{children}</div>
      {rightSlot}
    </button>
  )
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return (
    <div className="px-2.5 pt-2 pb-1 text-[11px] uppercase tracking-[.05em] text-fg-subtle font-bold text-start">
      {children}
    </div>
  )
}

export function MenuDivider() {
  return <div className="h-px bg-line my-1.5 mx-1" />
}
