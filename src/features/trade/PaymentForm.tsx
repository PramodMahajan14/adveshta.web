import { useState, type FormEvent } from 'react'
import { IndianRupee } from 'lucide-react'
import { Field } from '@/components/forms/Field'
import { Input } from '@/components/forms/controls'
import { Button } from '@/components/ui/Button'
import { formatMoney, todayYmd } from '@/lib/format'
import { openWindow, type WindowContext } from '@/store/useWindowStore'
import { methodNumber, METHODS, usePay, WORDS, type Kind, type PayMethod } from './api'

/** Against one bill (documentId) or a party's oldest bills (partyId). */
export interface PayTarget { documentId?: string; partyId?: string; title: string; due: number }

export const openPayment = (kind: Kind, target: PayTarget) =>
  openWindow({ id: `pay-${target.documentId ?? target.partyId}`, title: WORDS[kind].pay, icon: <IndianRupee />, size: 'sm', render: (ctx) => <PaymentForm ctx={ctx} kind={kind} target={target} /> })

export function MethodSelect({ value, onChange }: { value: PayMethod; onChange: (m: PayMethod) => void }) {
  return (
    <select aria-label="Payment method" value={value} onChange={(e) => onChange(e.target.value as PayMethod)} className="h-[38px] w-full rounded-sm border border-line-strong bg-surface px-2 text-[13px]">
      {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
    </select>
  )
}

function PaymentForm({ ctx, kind, target }: { ctx: WindowContext; kind: Kind; target: PayTarget }) {
  const [amount, setAmount] = useState(String(target.due))
  const [method, setMethod] = useState<PayMethod>('Cash')
  const [date, setDate] = useState(todayYmd())
  const [note, setNote] = useState('')
  const save = usePay(kind, ctx.close)
  const valid = Number(amount) > 0 && Number(amount) <= target.due && !!date

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (valid) save.mutate({ documentId: target.documentId ?? null, partyId: target.partyId ?? null, amount: Number(amount), method: methodNumber[method], date, note })
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <p className="m-0 mb-3 text-[13px]"><b>{target.title}</b><br /><span className="text-fg-muted">Due {formatMoney(target.due)}{target.partyId ? ' · the oldest bills are paid first' : ''}</span></p>
        <Field label="Amount (₹)" required error={Number(amount) > target.due ? 'More than what is due' : undefined}><Input type="number" min={0} step="0.01" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Method"><MethodSelect value={method} onChange={setMethod} /></Field>
          <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        </div>
        <Field label="Note" className="mb-0"><Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Field>
      </div>
      <div className="flex shrink-0 justify-end gap-2.5 border-t border-line px-5 py-3.5">
        <Button type="button" variant="secondary" onClick={ctx.close}>Cancel</Button>
        <Button type="submit" loading={save.isPending} disabled={!valid}>Save</Button>
      </div>
    </form>
  )
}
