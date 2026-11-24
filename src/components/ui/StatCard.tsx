import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Card } from './Card'

export type StatTone = 'brand' | 'success' | 'warning' | 'info' | 'violet' | 'danger'

const toneClass: Record<StatTone, string> = {
  brand: 'bg-brand-50 text-brand-600',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
  violet: 'bg-violet-soft text-violet',
  danger: 'bg-danger-soft text-danger',
}

export interface StatCardProps {
  icon: ReactNode
  tone?: StatTone
  value: ReactNode
  label: ReactNode
  delta?: { direction: 'up' | 'down' | 'flat'; label: ReactNode }
  className?: string
}

export function StatCard({ icon, tone = 'brand', value, label, delta, className }: StatCardProps) {
  return (
    <Card hoverable className={cn('flex flex-col gap-2.5 p-5', className)}>
      <div className="flex items-center justify-between">
        <div
          className={cn(
            'size-[38px] rounded-[10px] flex items-center justify-center shrink-0 [&_svg]:size-[19px]',
            toneClass[tone],
          )}
        >
          {icon}
        </div>
        {delta && (
          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full py-0.5 pl-[5px] pr-[7px] text-xs font-bold [&_svg]:size-3',
              delta.direction === 'up' && 'text-success bg-success-soft',
              delta.direction === 'down' && 'text-danger bg-danger-soft',
              delta.direction === 'flat' && 'text-fg-subtle bg-sunken',
            )}
          >
            {delta.direction === 'up' && <ArrowUpRight />}
            {delta.direction === 'down' && <ArrowDownRight />}
            {delta.label}
          </span>
        )}
      </div>
      <div className="text-[26px] font-bold tracking-[-.02em] leading-[1.1]">{value}</div>
      <div className="text-fg-muted text-[12.6px] font-semibold">{label}</div>
    </Card>
  )
}
