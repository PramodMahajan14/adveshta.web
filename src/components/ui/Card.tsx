import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, hoverable, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'bg-surface border border-line rounded-md shadow-xs',
        hoverable &&
        'transition-[box-shadow,border-color,transform] hover:shadow-md hover:border-line-strong hover:-translate-y-px',
        className,
      )}
      {...props}
    />
  )
})

interface CardHeaderProps {
  title?: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
  className?: string
  children?: ReactNode
}

export function CardHeader({ title, subtitle, actions, className, children }: CardHeaderProps) {
  return (
    <div
      className={cn(
        'block sm:flex items-center justify-between gap-2.5 px-5 py-4 border-b border-line max-sm:px-3.5 max-sm:py-3',
        className,
      )}
    >
      {children ?? (
        <div className="min-w-0">
          {title && <h3 className="text-[14.5px] font-bold tracking-[-.005em] m-0">{title}</h3>}
          {subtitle && <div className="text-xs text-fg-subtle mt-0.5 font-medium">{subtitle}</div>}
        </div>
      )}
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

export function CardBody({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 py-[18px] max-sm:px-3.5 max-sm:py-3.5', className)} {...props} />
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('px-5 py-3 border-t border-line max-sm:px-3.5', className)} {...props} />
}
