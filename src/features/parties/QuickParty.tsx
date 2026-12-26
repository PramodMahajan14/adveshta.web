import { useState, type FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
import { Field } from '@/components/forms/Field'
import { Input } from '@/components/forms/controls'
import { Button } from '@/components/ui/Button'
import { openWindow, type WindowContext } from '@/store/useWindowStore'
import { useSaveParty } from './api'

type Type = 'customer' | 'supplier'
type Added = (party: { value: string; label: string }) => void

/** Add a party without leaving a half-entered sale or purchase; the rest can be filled in later under Parties. */
export const openQuickParty = (type: Type, onAdded: Added) =>
  openWindow({ id: `quick-${type}`, title: `New ${type}`, icon: <UserPlus />, size: 'sm', render: (ctx) => <QuickParty ctx={ctx} type={type} onAdded={onAdded} /> })

function QuickParty({ ctx, type, onAdded }: { ctx: WindowContext; type: Type; onAdded: Added }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const save = useSaveParty(undefined, (id) => { onAdded({ value: id, label: name.trim() }); ctx.close() })
  const badPhone = !/^\s*(\+?[0-9 -]{6,20})?\s*$/.test(phone)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (name.trim() && !badPhone)
      save.mutate({ name, phone, isCustomer: type === 'customer', isSupplier: type === 'supplier', email: '', gstin: '', addresses: [], contacts: [] })
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <Field label="Name" required><Input autoFocus value={name} maxLength={200} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Mobile number" error={badPhone ? 'Enter a valid mobile number' : undefined} className="mb-0"><Input type="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} /></Field>
      </div>
      <div className="flex shrink-0 justify-end gap-2.5 border-t border-line px-5 py-3.5">
        <Button type="button" variant="secondary" onClick={ctx.close}>Cancel</Button>
        <Button type="submit" loading={save.isPending} disabled={!name.trim() || badPhone}>Add</Button>
      </div>
    </form>
  )
}
