import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import { Select as SelectField, type SelectProps } from '@/components/forms/Select'
import { Button } from '@/components/ui/Button'
import { CanSoda } from 'lucide-react';

/** react-hook-form binding for the searchable Select (value '' ⇄ null). */
export function SelectCtl<T extends FieldValues>({ control, name, onApi, ...rest }: { control: Control<T>; name: Path<T> } & Omit<SelectProps, 'value' | 'onChange'>) {
  return (
    <Controller control={control} name={name} render={({ field }) => (
      <SelectField {...rest} value={(field.value as string) || null} onChange={(v) => field.onChange(v ?? '')} onApi={onApi} />
    )} />
  )
}

/** Window-form footer, identical across the reference's manage forms. */
export function FormFooter({ onCancel, saving }: { onCancel: () => void; saving: boolean }) {
  return (
    <div className="shrink-0 flex justify-end gap-2.5 px-5 py-3.5 border-t border-line">
      <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
      <Button type="submit" loading={saving}>Submit</Button>
    </div>
  )
}
