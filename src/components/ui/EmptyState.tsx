import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface EmptyStateProps {
  icon?: ReactNode
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
  className?: string
  /** `sm` for cards / widgets: smaller icon and padding. */
  size?: 'sm' | 'md'
}

export function EmptyState({ icon, title, description, action, className, size = 'md' }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center px-5 text-fg-subtle',
        size === 'sm' ? 'py-6' : 'py-14',
        className,
      )}
    >
      {icon && <div className={cn('opacity-50', size === 'sm' ? 'mb-2.5 [&_svg]:size-8' : 'mb-3.5 [&_svg]:size-11')}>{icon}</div>}
      <h4 className="m-0 mb-1 text-fg-muted text-sm font-semibold">{title}</h4>
      {description && <p className="m-0 text-[12.5px] max-w-[320px]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
