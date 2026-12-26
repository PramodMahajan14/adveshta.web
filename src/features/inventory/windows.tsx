import { useState, type FormEvent, type ReactNode } from 'react'
import { History, IndianRupee, PackagePlus, Scale, TriangleAlert } from 'lucide-react'
import { Field } from '@/components/forms/Field'
import { Input } from '@/components/forms/controls'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatMoney, formatQty } from '@/lib/format'
import { openWindow, type WindowContext } from '@/store/useWindowStore'
import { movementTitle, useAdjustStock, useOpeningStock, useSetMinimum, useSetPrice, useStock, useStockHistory, type StockRow } from './api'

const title = (row: StockRow) => `${row.itemName} · ${row.variantName}`
const isAmount = (v: string) => v.trim() !== '' && Number(v) >= 0

function Form({ ctx, onSubmit, saving, disabled, children }: { ctx: WindowContext; onSubmit: () => void; saving: boolean; disabled: boolean; children: ReactNode }) {
  const submit = (e: FormEvent) => { e.preventDefault(); if (!disabled) onSubmit() }
  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
      <div className="flex shrink-0 justify-end gap-2.5 border-t border-line px-5 py-3.5">
        <Button type="button" variant="secondary" onClick={ctx.close} disabled={saving}>Cancel</Button>
        <Button type="submit" loading={saving} disabled={disabled}>Save</Button>
      </div>
    </form>
  )
}

export const openPrice = (row: StockRow) =>
  openWindow({ id: `stock-price-${row.itemVariantId}`, title: 'Selling price', icon: <IndianRupee />, size: 'sm', render: (ctx) => <Price ctx={ctx} row={row} /> })

function Price({ ctx, row }: { ctx: WindowContext; row: StockRow }) {
  const [value, setValue] = useState(row.sellingPrice?.toString() ?? '')
  const save = useSetPrice(row.itemVariantId, ctx.close)
  return (
    <Form ctx={ctx} saving={save.isPending} disabled={!isAmount(value)} onSubmit={() => save.mutate(Number(value))}>
      <p className="m-0 mb-3 text-[13px] font-semibold">{title(row)}</p>
      <Field label={`Price per ${row.unit} (₹)`} required className="mb-0"><Input type="number" min={0} step="0.01" autoFocus value={value} onChange={(e) => setValue(e.target.value)} /></Field>
    </Form>
  )
}

export const openMinimum = (row: StockRow) =>
  openWindow({ id: `stock-minimum-${row.itemVariantId}`, title: 'Low stock alert', icon: <TriangleAlert />, size: 'sm', render: (ctx) => <Minimum ctx={ctx} row={row} /> })

function Minimum({ ctx, row }: { ctx: WindowContext; row: StockRow }) {
  const [value, setValue] = useState(String(row.minimumStock))
  const save = useSetMinimum(row.itemVariantId, ctx.close)
  return (
    <Form ctx={ctx} saving={save.isPending} disabled={!isAmount(value)} onSubmit={() => save.mutate(Number(value))}>
      <p className="m-0 mb-3 text-[13px] font-semibold">{title(row)}</p>
      <Field label={`Warn when stock is at or below (${row.unit})`} hint="0 turns the alert off." className="mb-0"><Input type="number" min={0} step="any" autoFocus value={value} onChange={(e) => setValue(e.target.value)} /></Field>
    </Form>
  )
}

export const openAdjust = (row: StockRow) =>
  openWindow({ id: `stock-adjust-${row.itemVariantId}`, title: 'Correct stock', icon: <Scale />, size: 'sm', render: (ctx) => <Adjust ctx={ctx} row={row} /> })

function Adjust({ ctx, row }: { ctx: WindowContext; row: StockRow }) {
  const [counted, setCounted] = useState('')
  const [reason, setReason] = useState('')
  const save = useAdjustStock(ctx.close)
  const difference = isAmount(counted) ? Number(counted) - (row.quantity ?? 0) : null
  return (
    <Form ctx={ctx} saving={save.isPending} disabled={!difference || !reason.trim()}
      onSubmit={() => save.mutate({ itemVariantId: row.itemVariantId, countedQuantity: Number(counted), reason })}>
      <p className="m-0 mb-1 text-[13px] font-semibold">{title(row)}</p>
      <p className="m-0 mb-3 text-[12.5px] text-fg-muted">On record: {formatQty(row.quantity ?? 0)} {row.unit}</p>
      <Field label={`Quantity you counted (${row.unit})`} required hint={difference ? `${difference > 0 ? 'Adds' : 'Removes'} ${formatQty(Math.abs(difference))} ${row.unit}` : undefined}>
        <Input type="number" min={0} step="any" autoFocus value={counted} onChange={(e) => setCounted(e.target.value)} />
      </Field>
      <Field label="Reason" required className="mb-0"><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Damaged, miscounted, found…" maxLength={400} /></Field>
    </Form>
  )
}

export const openHistory = (row: StockRow) =>
  openWindow({ id: `stock-history-${row.itemVariantId}`, title: 'Stock history', icon: <History />, size: 'md', render: () => <Movements row={row} /> })

function Movements({ row }: { row: StockRow }) {
  const { data, isLoading } = useStockHistory(row.itemVariantId)
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-5">
      <p className="m-0 mb-3 text-[13px] font-semibold">{title(row)}</p>
      {isLoading ? <Skeleton className="h-24 w-full" /> : !data?.length ? (
        <p className="m-0 text-[13px] text-fg-muted">No stock has been recorded yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {data.map((m) => (
            <li key={m.id} className="flex items-start justify-between gap-3 border-b border-line py-2.5 text-[12.8px] last:border-0">
              <div>
                <div className="font-semibold">{movementTitle(m)}</div>
                <div className="text-[12px] text-fg-muted">{m.unitCost != null ? `Cost ${formatMoney(m.unitCost)} per ${row.unit}` : ''}</div>
                <div className="text-[11.5px] text-fg-subtle">{new Date(m.createdAt).toLocaleString('en-IN')}</div>
              </div>
              <div className="text-right">
                <div className={m.quantity > 0 ? 'font-bold text-success' : 'font-bold text-danger'}>{m.quantity > 0 ? '+' : ''}{formatQty(m.quantity)}</div>
                <div className="text-[11.5px] text-fg-subtle">Balance {formatQty(m.balanceAfter)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const openOpeningStock = (only?: StockRow) =>
  openWindow({ id: `opening-stock-${only?.itemVariantId ?? 'all'}`, title: 'Opening stock', icon: <PackagePlus />, size: 'lg', render: (ctx) => <Opening ctx={ctx} only={only} /> })

function Opening({ ctx, only }: { ctx: WindowContext; only?: StockRow }) {
  const { data, isLoading } = useStock({ pageNumber: 1, pageSize: 100, search: '', filter: 'none' })
  const [values, setValues] = useState<Record<string, { quantity: string; cost: string }>>({})
  const save = useOpeningStock(ctx.close)
  const rows = only ? [only] : data?.data ?? []
  const filled = Object.entries(values)
    .filter(([, v]) => Number(v.quantity) > 0)
    .map(([itemVariantId, v]) => ({ itemVariantId, quantity: Number(v.quantity), unitCost: v.cost.trim() ? Number(v.cost) : null }))
  const set = (id: string, key: 'quantity' | 'cost', value: string) =>
    setValues((all) => ({ ...all, [id]: { ...(all[id] ?? { quantity: '', cost: '' }), [key]: value } }))

  return (
    <Form ctx={ctx} saving={save.isPending} disabled={!filled.length} onSubmit={() => save.mutate(filled)}>
      <p className="m-0 mb-3 text-[12.8px] text-fg-muted">Enter what you have today. Leave a row empty to skip it; you can add it later.</p>
      {!only && isLoading ? <Skeleton className="h-32 w-full" /> : !rows.length ? (
        <p className="m-0 text-[13px]">Every variant already has stock. Use “Correct” to change a quantity.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col p-0">
          {rows.map((r) => (
            <li key={r.itemVariantId} className="grid grid-cols-[1fr_110px_110px] items-center gap-2 border-b border-line py-2 last:border-0">
              <div className="min-w-0 text-[12.8px]">
                <div className="truncate font-semibold">{title(r)}</div>
                <div className="text-[11.5px] text-fg-subtle">{r.code} · {r.unit}</div>
              </div>
              <Input type="number" min={0} step="any" placeholder="Quantity" aria-label={`Quantity of ${title(r)}`} value={values[r.itemVariantId]?.quantity ?? ''} onChange={(e) => set(r.itemVariantId, 'quantity', e.target.value)} />
              <Input type="number" min={0} step="0.01" placeholder="Cost ₹" aria-label={`Cost of ${title(r)}`} value={values[r.itemVariantId]?.cost ?? ''} onChange={(e) => set(r.itemVariantId, 'cost', e.target.value)} />
            </li>
          ))}
        </ul>
      )}
      {!only && (data?.totalCount ?? 0) > 100 && <p className="m-0 mt-2 text-[12px] text-fg-subtle">Showing 100 of {data?.totalCount}. Save these, then open this again.</p>}
    </Form>
  )
}
