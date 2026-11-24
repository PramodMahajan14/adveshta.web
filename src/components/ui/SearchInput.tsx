import { forwardRef, type InputHTMLAttributes } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Spinner } from './Spinner'

export interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  containerClassName?: string
  /** Shows a clear (×) button while there is text; called when it is pressed. */
  onClear?: () => void
  /** Shows a small spinner in place of the clear button (e.g. while a search request is in flight). */
  busy?: boolean
  /** `md` matches the 38px height of form fields and buttons. Default `sm` (34px) is unchanged. */
  inputSize?: 'sm' | 'md'
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { className, containerClassName, onClear, busy, inputSize = 'sm', ...props },
  ref,
) {
  const hasText = String(props.value ?? '').length > 0
  return (
    <div
      className={cn(
        'flex items-center gap-2 px-2.5 rounded-sm bg-sunken border border-transparent text-fg-subtle transition-all focus-within:border-brand-300 focus-within:bg-surface',
        inputSize === 'md' ? 'h-[38px] px-3 gap-2.5' : 'h-[34px]',
        containerClassName,
      )}
    >
      <Search className={cn('shrink-0', inputSize === 'md' ? 'size-4' : 'size-[15px]')} />
      <input
        ref={ref}
        type="text"
        className={cn(
          'border-none bg-transparent outline-none text-fg w-full placeholder:text-fg-subtle',
          inputSize === 'md' ? 'text-[13.3px]' : 'text-[12.8px]',
          className,
        )}
        {...props}
      />
      {busy ? (
        <Spinner className="size-3.5 shrink-0" />
      ) : (
        onClear &&
        hasText && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={onClear}
            className="grid size-5 shrink-0 place-items-center rounded-full text-fg-subtle hover:bg-line hover:text-fg"
          >
            <X className="size-3.5" />
          </button>
        )
      )}
    </div>
  )
})
