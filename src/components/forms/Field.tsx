import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface FieldProps {
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  htmlFor?: string
  className?: string
  children: ReactNode
}

export function Field({ label, hint, error, required, htmlFor, className, children }: FieldProps) {
  return (
    <div className={cn('mb-4', className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-[12.6px] font-semibold mb-1.5 text-fg">
          {label}
          {required && <span className="text-danger"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <div className="text-[11.5px] text-danger mt-1.5">{error}</div>
      ) : hint ? (
        <div className="text-[11.5px] text-fg-subtle mt-1.5">{hint}</div>
      ) : null}
    </div>
  )
}
