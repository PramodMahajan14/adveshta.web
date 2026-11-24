import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

const base =
  'w-full rounded-sm border border-line-strong bg-surface text-fg text-[13.3px] outline-none transition-[border-color,box-shadow] placeholder:text-fg-subtle focus:border-brand-400 focus:shadow-[0_0_0_3px_var(--brand-50)] disabled:opacity-60'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(base, 'h-[38px] px-3', className)} {...props} />
  },
)

/** A numeric input with a currency-symbol addon merged into its left edge
 *  as one bordered control — ported from marco.pms.web's Bootstrap
 *  `input-group` + `input-group-text` pattern (every Rate/Amount field in
 *  the app used this; the plain `<Input>` with a floating symbol beside it
 *  wasn't a match). The wrapper carries the border/focus ring so the addon
 *  and input read as a single field, not two. */
export const AmountInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { symbol: string }>(
  function AmountInput({ symbol, className, disabled, ...props }, ref) {
    return (
      <div
        className={cn(
          'flex h-[38px] items-stretch overflow-hidden rounded-sm border border-line-strong bg-surface transition-[border-color,box-shadow]',
          'has-[input:focus]:border-brand-400 has-[input:focus]:shadow-[0_0_0_3px_var(--brand-50)]',
          disabled && 'opacity-60',
          className,
        )}
      >
        <span className="flex shrink-0 items-center border-r border-line-strong bg-sunken px-2 text-[12.6px] text-fg-subtle">{symbol}</span>
        <input
          ref={ref}
          type="number"
          disabled={disabled}
          className="min-w-0 flex-1 border-0 bg-transparent px-2 text-right text-[13.3px] text-fg outline-none placeholder:text-fg-subtle"
          {...props}
        />
      </div>
    )
  },
)

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, ...props }, ref) {
    return <select ref={ref} className={cn(base, 'h-[38px] px-3 pr-8 appearance-none bg-[length:16px] bg-[right_10px_center] bg-no-repeat', className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238890a0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...props} />
  },
)

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(base, 'py-2.5 px-3 resize-y min-h-[76px]', className)} {...props} />
  },
)

/** Themed checkbox — brand accent, fixed 16px box. Use instead of a bare `<input type="checkbox">`,
 *  which renders with the browser's default blue/size and clashes with the app theme. */
export const Checkbox = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(
  function Checkbox({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        type="checkbox"
        className={cn('size-4 shrink-0 cursor-pointer accent-brand-500 disabled:cursor-not-allowed disabled:opacity-60', className)}
        {...props}
      />
    )
  },
)

/** Themed radio button — same brand accent as Checkbox. Use instead of a bare
 *  `<input type="radio">`, which renders with the browser's/OS's own native
 *  styling (a different size/colour per platform) and looks out of place
 *  next to the rest of the themed form controls. */
export const Radio = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(
  function Radio({ className, ...props }, ref) {
    return (
      <input
        ref={ref}
        type="radio"
        className={cn('size-4 shrink-0 cursor-pointer accent-brand-500 disabled:cursor-not-allowed disabled:opacity-60', className)}
        {...props}
      />
    )
  },
)
