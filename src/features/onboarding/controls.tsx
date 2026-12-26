import { useId, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Choice as Option } from './api'

type Choice = Option & { hint?: string }

interface GroupProps {
  label: string
  options: Choice[]
  error?: string
  columns?: 2 | 3 | 4
}

type ChoiceGroupProps = GroupProps &
  ({ multiple?: false; value: string; onChange: (value: string) => void } | { multiple: true; value: string[]; onChange: (value: string[]) => void })

/** Selectable cards backed by real radios / checkboxes, so keyboard and screen readers work. */
export function ChoiceGroup(props: ChoiceGroupProps) {
  const { label, options, error, columns = 3 } = props
  const name = useId()

  const isOn = (code: string) => (props.multiple ? props.value.includes(code) : props.value === code)
  const toggle = (code: string) => {
    if (!props.multiple) return props.onChange(code)
    props.onChange(isOn(code) ? props.value.filter((c) => c !== code) : [...props.value, code])
  }

  return (
    <fieldset className="m-0 mb-5 border-0 p-0">
      <legend className="mb-2 p-0 text-[12.6px] font-semibold text-fg">
        {label}
        {props.multiple && <span className="font-normal text-fg-subtle"> · select all that apply</span>}
      </legend>
      <div className={cn('grid gap-2', columns === 2 && 'sm:grid-cols-2', columns === 3 && 'sm:grid-cols-3', columns === 4 && 'grid-cols-2 sm:grid-cols-4')}>
        {options.map((o) => (
          <label
            key={o.code}
            className={cn(
              'flex cursor-pointer items-center gap-2.5 rounded-sm border px-3 py-2.5 transition-colors has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-brand-400',
              isOn(o.code) ? 'border-brand-500 bg-brand-50' : 'border-line-strong bg-surface hover:bg-sunken',
            )}
          >
            <input type={props.multiple ? 'checkbox' : 'radio'} name={name} className="sr-only" checked={isOn(o.code)} onChange={() => toggle(o.code)} />
            <span className="min-w-0 flex-1">
              <span className="block text-[13.3px] font-semibold">{o.name}</span>
              {o.hint && <span className="block text-[11.5px] text-fg-subtle">{o.hint}</span>}
            </span>
            {isOn(o.code) && <Check className="size-4 shrink-0 text-brand-600" />}
          </label>
        ))}
      </div>
      {error && <div role="alert" className="mt-1.5 text-[11.5px] text-danger">{error}</div>}
    </fieldset>
  )
}

export function ToggleRow({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-0">
      <div>
        <div className="text-[13.3px] font-semibold">{label}</div>
        <div className="text-[11.5px] text-fg-subtle">{hint}</div>
      </div>
      {children}
    </div>
  )
}
