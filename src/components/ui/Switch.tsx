import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  'aria-label': string
  knobIcon?: ReactNode
  className?: string
  disabled?: boolean
}

export function Switch({ checked, onChange, knobIcon, className, disabled, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className={cn(
        'w-[38px] h-[22px] rounded-full border relative cursor-pointer shrink-0 transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-brand-500 border-brand-500' : 'bg-sunken border-line-strong',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 size-4 rounded-full bg-surface shadow-sm transition-transform flex items-center justify-center [&_svg]:size-[10px] [&_svg]:text-fg-subtle',
          checked && 'translate-x-4',
        )}
      >
        {knobIcon}
      </span>
    </button>
  )
}
