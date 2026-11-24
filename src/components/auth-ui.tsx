import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('size-5 animate-spin text-brand-500', className)} aria-label="Loading" />
}

export function PageSpinner({ inline = false }: { inline?: boolean }) {
  return (
    <div className={cn('flex items-center justify-center', inline ? 'min-h-[40vh]' : 'min-h-[var(--app-vh)] bg-canvas')}>
      <Spinner className="size-7" />
    </div>
  )
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger'
  loading?: boolean
  block?: boolean
  rightIcon?: ReactNode
}

export function Button({ variant = 'primary', loading, block, rightIcon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-[13.5px] font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-60',
        variant === 'primary' && 'bg-brand-500 text-white hover:bg-brand-600',
        variant === 'ghost' && 'text-fg-muted hover:bg-sunken hover:text-fg',
        variant === 'outline' && 'border border-line bg-surface text-fg hover:bg-sunken',
        variant === 'danger' && 'bg-danger text-white hover:opacity-90',
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner className="size-4 text-current" /> : null}
      {children}
      {!loading && rightIcon ? <span className="[&>svg]:size-4">{rightIcon}</span> : null}
    </button>
  )
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13.5px] outline-none transition-shadow',
        'placeholder:text-fg-subtle focus:border-brand-500 focus:ring-4 focus:ring-brand-100',
        className,
      )}
      {...rest}
    />
  )
})

export function Field({ label, error, children, className }: { label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('mb-4 block', className)}>
      <span className="mb-1.5 block text-[12.5px] font-semibold text-fg">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-[12px] text-danger">{error}</span> : null}
    </label>
  )
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success'; children: ReactNode }) {
  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'mb-5 rounded-lg px-3 py-2.5 text-[12.8px]',
        kind === 'error' ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success',
      )}
    >
      {children}
    </div>
  )
}
