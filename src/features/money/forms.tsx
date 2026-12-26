import { useState, type FormEvent, type ReactNode } from 'react'
import { PiggyBank, ReceiptText } from 'lucide-react'
import { Field } from '@/components/forms/Field'
import { Input, Radio } from '@/components/forms/controls'
import { Button } from '@/components/ui/Button'
import { methodNumber, type PayMethod } from '@/features/trade/api'
import { MethodSelect } from '@/features/trade/PaymentForm'
import { todayYmd } from '@/lib/format'
import { openWindow, type WindowContext } from '@/store/useWindowStore'
import { useAddMoney, useSaveExpense, type Expense } from './api'

const CATEGORIES = ['Rent', 'Electricity', 'Salaries', 'Transport', 'Repairs', 'Phone and internet', 'Tea and snacks', 'Other']

function Form({ ctx, saving, valid, onSave, children }: { ctx: WindowContext; saving: boolean; valid: boolean; onSave: () => void; children: ReactNode }) {
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (valid) onSave() }} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      <div className="flex shrink-0 justify-end gap-2.5 border-t border-line px-5 py-3.5">
        <Button type="button" variant="secondary" onClick={ctx.close}>Cancel</Button>
        <Button type="submit" loading={saving} disabled={!valid}>Save</Button>
      </div>
    </form>
  )
}

export const openExpense = (expense?: Expense) =>
  openWindow({ id: `expense-${expense?.id ?? 'new'}`, title: expense ? 'Edit expense' : 'New expense', icon: <ReceiptText />, size: 'sm', render: (ctx) => <ExpenseForm ctx={ctx} expense={expense} /> })

function ExpenseForm({ ctx, expense }: { ctx: WindowContext; expense?: Expense }) {
  const [category, setCategory] = useState(expense?.category ?? '')
  const [amount, setAmount] = useState(expense?.amount.toString() ?? '')
  const [method, setMethod] = useState<PayMethod>(expense?.method ?? 'Cash')
  const [date, setDate] = useState(expense?.date ?? todayYmd())
  const [note, setNote] = useState(expense?.note ?? '')
  const save = useSaveExpense(expense?.id, ctx.close)
  return (
    <Form ctx={ctx} saving={save.isPending} valid={!!category.trim() && Number(amount) > 0 && !!date}
      onSave={() => save.mutate({ category, amount: Number(amount), method: methodNumber[method], date, note })}>
      <Field label="Category" required><Input list="expense-categories" autoFocus value={category} maxLength={100} onChange={(e) => setCategory(e.target.value)} placeholder="Rent, Electricity…" /></Field>
      <datalist id="expense-categories">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
      <Field label="Amount (₹)" required><Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Paid by"><MethodSelect value={method} onChange={setMethod} /></Field>
        <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label="Note" className="mb-0"><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} /></Field>
    </Form>
  )
}

export const openMoney = () =>
  openWindow({ id: 'add-money', title: 'Add or take money', icon: <PiggyBank />, size: 'sm', render: (ctx) => <MoneyForm ctx={ctx} /> })

function MoneyForm({ ctx }: { ctx: WindowContext }) {
  const [out, setOut] = useState(false)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PayMethod>('Cash')
  const [date, setDate] = useState(todayYmd())
  const [note, setNote] = useState('')
  const save = useAddMoney(ctx.close)
  return (
    <Form ctx={ctx} saving={save.isPending} valid={Number(amount) > 0 && !!note.trim() && !!date}
      onSave={() => save.mutate({ direction: out ? 1 : 0, method: methodNumber[method], amount: Number(amount), date, note })}>
      <p className="m-0 mb-3 text-[12.6px] text-fg-muted">For your opening cash or bank balance, money you put in, or money you take out. Not for sales or expenses.</p>
      <div className="mb-4 flex gap-5 text-[13px]">
        <label className="flex items-center gap-2"><Radio checked={!out} onChange={() => setOut(false)} />Money in</label>
        <label className="flex items-center gap-2"><Radio checked={out} onChange={() => setOut(true)} />Money out</label>
      </div>
      <Field label="Amount (₹)" required><Input type="number" min={0} step="0.01" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Cash or bank"><MethodSelect value={method} onChange={setMethod} /></Field>
        <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      </div>
      <Field label="Reason" required className="mb-0"><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Opening balance" /></Field>
    </Form>
  )
}
