import { cva, type VariantProps } from 'class-variance-authority'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Spinner } from './Spinner'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-[7px] rounded-sm border border-transparent font-semibold whitespace-nowrap transition-all duration-100 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-500 text-fg-on-brand shadow-[0_1px_0_rgba(0,0,0,.04),0_1px_2px_hsl(var(--shadow-color)/.15)] hover:bg-brand-600',
        secondary: 'bg-surface text-fg border-line-strong hover:bg-sunken',
        ghost: 'bg-transparent text-fg-muted hover:bg-sunken hover:text-fg',
        danger: 'bg-danger text-white hover:brightness-95',
        'outline-danger': 'bg-transparent border-danger-soft text-danger hover:bg-danger-soft',
      },
      size: {
        sm: 'h-[30px] px-[11px] text-[12.3px] rounded-[7px] [&_svg]:size-[15px]',
        md: 'h-9 px-[14px] text-[13px] [&_svg]:size-4',
        lg: 'h-11 px-5 text-sm rounded-[10px] [&_svg]:size-[18px]',
      },
      block: { true: 'w-full' },
      iconOnly: { true: 'px-0 aspect-square' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, iconOnly, loading, leftIcon, rightIcon, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, block, iconOnly }), className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Spinner className="size-4" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  )
})
