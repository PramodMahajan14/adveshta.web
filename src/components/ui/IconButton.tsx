import { cva, type VariantProps } from 'class-variance-authority'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

const iconButtonVariants = cva(
  'relative inline-flex items-center justify-center rounded-sm border border-transparent bg-transparent text-fg-muted cursor-pointer shrink-0 transition-colors hover:bg-sunken hover:text-fg hover:border-line [&_svg]:shrink-0',
  {
    variants: {
      size: {
        sm: 'size-8 [&_svg]:size-[17px]',
        md: 'size-9 [&_svg]:size-[19px]',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

export interface IconButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof iconButtonVariants> {
  /** Small brand dot in the top-right corner (notifications). */
  dot?: boolean
  icon: ReactNode
  'aria-label': string
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { className, size, dot, icon, ...props },
  ref,
) {
  return (
    <button ref={ref} className={cn(iconButtonVariants({ size }), className)} {...props}>
      {icon}
      {dot && (
        <span className="absolute top-[7px] right-[7px] size-[7px] rounded-full bg-brand-500 border-2 border-surface" />
      )}
    </button>
  )
})
