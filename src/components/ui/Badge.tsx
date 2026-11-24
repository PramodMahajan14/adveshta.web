import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export const badgeVariants = cva(
  'inline-flex items-center gap-[5px] rounded-full font-bold leading-normal whitespace-nowrap text-[11.3px] px-[9px] py-[3px]',
  {
    variants: {
      tone: {
        success: 'bg-success-soft text-success',
        warning: 'bg-warning-soft text-warning',
        danger: 'bg-danger-soft text-danger',
        info: 'bg-info-soft text-info',
        violet: 'bg-violet-soft text-violet',
        neutral: 'bg-sunken text-fg-muted',
        brand: 'bg-brand-50 text-brand-600',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
)

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean
}

export function Badge({ className, tone, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export type BranchKind = 'infra' | 'service' | 'office' | 'base'

const branchClass: Record<BranchKind, string> = {
  infra: 'text-branch-infra bg-branch-infra/10',
  service: 'text-branch-service bg-branch-service/10',
  office: 'text-branch-office bg-branch-office/10',
  base: 'text-branch-base bg-branch-base/10',
}

/** Project → Base + Branch architecture chip. */
export function BranchChip({ kind, className }: { kind: BranchKind; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-current px-2 py-[3px] text-[11px] font-bold leading-normal whitespace-nowrap capitalize before:size-1.5 before:rounded-full before:bg-current before:shrink-0',
        branchClass[kind],
        className,
      )}
    >
      {kind}
    </span>
  )
}
