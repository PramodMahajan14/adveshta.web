import type { ReactNode } from 'react'
import { IconButton } from '@/components/ui/IconButton'
import { Tooltip } from '@/components/ui/Tooltip'
import { cn } from '@/lib/cn'

export interface RowAction {
  icon: ReactNode
  label: string
  danger?: boolean
  disabled?: boolean
  onClick: () => void
}

/**
 * Inline grid row actions — icon buttons shown directly in the Action cell
 * (no 3-dot dropdown). Pass to `<ServerGridView actionsRender={(row) => …} />`.
 * Falsy entries are dropped so callers can inline permission checks:
 *   items={[canEdit && {…}, canDelete && {…}]}
 */
export function RowActions({ items }: { items: (RowAction | false | null | undefined)[] }) {
  const visible = items.filter((a): a is RowAction => Boolean(a))
  if (visible.length === 0) return null
  return (
    <div className="flex items-center justify-end gap-0.5">
      {visible.map((a) => (
        <Tooltip key={a.label} label={a.label}>
          <IconButton
            size="sm"
            aria-label={a.label}
            icon={a.icon}
            disabled={a.disabled}
            onClick={a.onClick}
            className={cn(a.danger && 'hover:text-danger hover:border-danger/40')}
          />
        </Tooltip>
      ))}
    </div>
  )
}
