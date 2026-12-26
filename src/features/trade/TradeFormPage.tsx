import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Banknote, Check, Landmark, Minus, Plus, ShoppingCart, Smartphone, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Input } from '@/components/forms/controls'
import { Select } from '@/components/forms/Select'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import type { StockRow } from '@/features/inventory/api'
import { useParties } from '@/features/parties/api'
import { openQuickParty } from '@/features/parties/QuickParty'
import { cn } from '@/lib/cn'
import { formatMoney, formatQty, todayYmd } from '@/lib/format'
import { useDebounce } from '@/lib/hooks/useDebounce'
import { confirm } from '@/store/useConfirmStore'
import { methodNumber, useSaveTrade, WORDS, type Kind, type PayMethod } from './api'
import { ProductPicker } from './ProductPicker'

interface Line { row: StockRow; quantity: string; price: string }
type Pay = 'full' | 'part' | 'later'
const round = (n: number) => Math.round(n * 100) / 100

export function TradeFormPage({ kind }: { kind: Kind }) {
  const words = WORDS[kind]
  const sale = kind === 'sale'
  const navigate = useNavigate()

  const [party, setParty] = useState<{ value: string; label: string } | null>(null)
  const [partySearch, setPartySearch] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [buyerPhone, setBuyerPhone] = useState('')
  const [date, setDate] = useState(todayYmd())
  const [referenceNo, setReferenceNo] = useState('')
  const [note, setNote] = useState('')
  const [lines, setLines] = useState<Line[]>([])
  const [discount, setDiscount] = useState('')
  // A sale is usually paid on the spot; a supplier is usually paid later.
  const [pay, setPay] = useState<Pay>(sale ? 'full' : 'later')
  const [partAmount, setPartAmount] = useState('')
  const [cashGiven, setCashGiven] = useState('')
  const [method, setMethod] = useState<PayMethod>('Cash')

  const parties = useParties({ pageNumber: 1, pageSize: 20, search: useDebounce<string>(partySearch, 300), type: words.partyType, isActive: true }).data?.data ?? []
  const partyOptions = parties.map((p) => ({ value: p.id, label: p.name, hint: p.phone ?? undefined }))
  if (party && !partyOptions.some((o) => o.value === party.value)) partyOptions.unshift({ ...party, hint: undefined })

  const save = useSaveTrade(kind, (id) => navigate(`${words.path}/${id}`, { replace: true }))

  const change = (id: string, patch: Partial<Line>) => setLines((all) => all.map((l) => (l.row.itemVariantId === id ? { ...l, ...patch } : l)))
  const remove = (...ids: string[]) => setLines((all) => all.filter((l) => !ids.includes(l.row.itemVariantId)))
  const inCart = (id: string) => (lines.some((l) => l.row.itemVariantId === id) ? 1 : 0)
  /** New products join the bill; one already on it gets one more. */
  const add = (rows: StockRow[]) =>
    setLines((all) => rows.reduce((bill, row) => {
      const found = bill.find((l) => l.row.itemVariantId === row.itemVariantId)
      if (!found) return [...bill, { row, quantity: String(sale ? Math.min(1, row.quantity ?? 0) : 1), price: sale ? row.sellingPrice?.toString() ?? '' : '' }]
      return bill.map((l) => (l === found ? { ...l, quantity: step(l, 1) } : l))
    }, all))
  /** One more or one less, never below zero nor above the stock of a sale. */
  const step = (l: Line, by: number) => {
    const next = Math.max(0, Math.round(((Number(l.quantity) || 0) + by) * 10000) / 10000)
    return String(sale ? Math.min(next, l.row.quantity ?? 0) : next)
  }

  const amount = (l: Line) => round((Number(l.quantity) || 0) * (Number(l.price) || 0))
  const subTotal = round(lines.reduce((sum, l) => sum + amount(l), 0))
  const total = round(subTotal - (Number(discount) || 0))
  const paying = pay === 'full' ? total : pay === 'later' ? 0 : Number(partAmount) || 0
  const due = round(total - paying)
  const walkIn = sale && !party
  const badPhone = walkIn && !/^\s*(\+?[0-9 -]{6,20})?\s*$/.test(buyerPhone)
  const tooMany = (l: Line) => sale && Number(l.quantity) > (l.row.quantity ?? 0)

  const problem =
    !lines.length ? 'Add at least one product.'
    : lines.some((l) => !(Number(l.quantity) > 0)) ? 'Enter a quantity for every product.'
    : lines.some((l) => l.price.trim() === '' || Number(l.price) < 0) ? `Enter the ${sale ? 'price' : 'cost'} of every product.`
    : lines.some(tooMany) ? 'You are selling more than you have.'
    : total < 0 ? 'The discount is more than the total.'
    : !sale && !party ? 'Choose a supplier.'
    : paying > total ? 'The amount paid is more than the total.'
    : badPhone ? 'Enter a valid mobile number.'
    : walkIn && paying !== total && !buyerName.trim() ? "Enter the customer's name to sell on credit."
    : !date ? 'Choose a date.'
    : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (problem) return
    save.mutate({
      partyId: party?.value ?? null, customerName: walkIn ? buyerName : '', customerPhone: walkIn ? buyerPhone : '',
      date, referenceNo, note, discount: Number(discount) || 0, paid: paying, method: methodNumber[method],
      lines: lines.map((l) => ({ itemVariantId: l.row.itemVariantId, quantity: Number(l.quantity), unitPrice: Number(l.price) })),
    })
  }

  const clear = () =>
    confirm({ title: 'Clear the bill', message: 'Remove every product from this bill?', confirmLabel: 'Clear', tone: 'danger', onConfirm: () => setLines([]) })

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: words.list, to: words.path }, { label: 'New' }]} title={`New ${words.one.toLowerCase()}`}
        subtitle={sale ? 'Pick products, take payment, done.' : 'Pick what you bought and enter what it cost.'} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <ProductPicker sale={sale} inCart={inCart} onAdd={add} onRemove={(ids) => remove(...ids)} />

        <form onSubmit={submit} className="flex min-w-0 flex-col gap-4">
          <Card>
            <div className="px-5 py-4">
              <Label>{sale ? 'Customer' : 'Supplier *'}</Label>
              <div className="flex gap-2">
                <Select className="min-w-0 flex-1" searchable clearable options={partyOptions} value={party?.value ?? null} onSearch={setPartySearch}
                  placeholder={sale ? 'Walk-in, or search saved customers' : 'Choose supplier'} onChange={(v) => setParty(partyOptions.find((o) => o.value === v) ?? null)} />
                <IconButton type="button" icon={<Plus className="size-4" />} aria-label={`New ${words.party.toLowerCase()}`} title={`New ${words.party.toLowerCase()}`} onClick={() => openQuickParty(words.partyType, setParty)} />
              </div>
              {walkIn && (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Input aria-label="Customer name" value={buyerName} maxLength={200} onChange={(e) => setBuyerName(e.target.value)} placeholder="Name (walk-in)" />
                  <Input aria-label="Mobile number" type="tel" inputMode="tel" value={buyerPhone} maxLength={20} aria-invalid={badPhone} onChange={(e) => setBuyerPhone(e.target.value)} placeholder="Mobile number" />
                </div>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div><Label>Date</Label><Input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                <div><Label>{sale ? 'Reference' : "Supplier's bill no."}</Label><Input aria-label="Reference" value={referenceNo} maxLength={50} onChange={(e) => setReferenceNo(e.target.value)} placeholder="Optional" /></div>
              </div>
            </div>
          </Card>

          <Card>
              <CardHeader title={`Bill · ${lines.length} ${lines.length === 1 ? 'product' : 'products'}`}
                actions={lines.length > 0 && <Button type="button" size="sm" variant="ghost" onClick={clear}>Clear</Button>} />
            {!lines.length ? (
              <p className="m-0 flex flex-col items-center gap-2 px-5 py-8 text-[12.8px] text-fg-subtle"><ShoppingCart className="size-8 opacity-50" />Tick a product to start the bill.</p>
            ) : (
              <ul className="m-0 list-none p-0">
                {lines.map((l) => (
                  <li key={l.row.itemVariantId} className="border-b border-line px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 text-[12.8px]">
                        <div className="truncate font-semibold">{l.row.itemName} · {l.row.variantName}</div>
                        <div className={cn('text-[11.5px]', tooMany(l) ? 'text-danger' : 'text-fg-subtle')}>{formatQty(l.row.quantity ?? 0)} {l.row.unit} in stock</div>
                      </div>
                      <IconButton type="button" size="sm" icon={<Trash2 className="size-4" />} aria-label={`Remove ${l.row.code}`} className="text-danger" onClick={() => remove(l.row.itemVariantId)} />
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex items-center rounded-sm border border-line-strong">
                        <button type="button" aria-label={`Less ${l.row.code}`} className="grid size-9 place-items-center hover:bg-sunken" onClick={() => change(l.row.itemVariantId, { quantity: step(l, -1) })}><Minus className="size-3.5" /></button>
                        <input type="number" min={0} step="any" aria-label={`Quantity of ${l.row.code}`} value={l.quantity} onChange={(e) => change(l.row.itemVariantId, { quantity: e.target.value })}
                          className="h-9 w-14 border-x border-line-strong bg-surface text-center text-[13px] font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
                        <button type="button" aria-label={`More ${l.row.code}`} className="grid size-9 place-items-center hover:bg-sunken" onClick={() => change(l.row.itemVariantId, { quantity: step(l, 1) })}><Plus className="size-3.5" /></button>
                      </div>
                      <span className="text-[12px] text-fg-subtle">×</span>
                      <Input type="number" min={0} step="0.01" aria-label={`Price of ${l.row.code}`} placeholder={sale ? 'Price' : 'Cost'} value={l.price}
                        onChange={(e) => change(l.row.itemVariantId, { price: e.target.value })} className="w-24" />
                      <b className="ml-auto text-[13.5px] tabular-nums">{formatMoney(amount(l))}</b>
                    </div>
                    {!sale && l.row.sellingPrice != null && Number(l.price) > l.row.sellingPrice && (
                      <div className="mt-1 text-[11.5px] text-warning">Cost is higher than your selling price of {formatMoney(l.row.sellingPrice)}.</div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="px-5 py-4">
              <div className="flex justify-between text-[13px]"><span className="text-fg-muted">Subtotal</span><b className="tabular-nums">{formatMoney(subTotal)}</b></div>
              <div className="mt-2 flex items-center justify-between gap-3 text-[13px]"><span className="text-fg-muted">Discount ₹</span><Input type="number" min={0} step="0.01" aria-label="Discount" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-28 text-right" /></div>
              <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3"><span className="text-[14px] font-bold">Total</span><span className="text-[26px] font-bold tabular-nums">{formatMoney(total)}</span></div>
            </div>


            <div className="border-t border-line px-5 py-4">
              <Label>{sale ? 'Payment received' : 'Payment made'}</Label>
              <Choice<Pay> value={pay} onChange={setPay} options={[{ value: 'full', label: 'Full' }, { value: 'part', label: 'Part' }, { value: 'later', label: 'Later' }]} />
              {pay === 'part' && <Input type="number" min={0} step="0.01" autoFocus aria-label="Amount paid now" placeholder={`${words.paid} now (₹)`} value={partAmount} onChange={(e) => setPartAmount(e.target.value)} className="mt-2" />}
              {pay !== 'later' && (
                <div className="mt-2">
                  <Choice<PayMethod> value={method} onChange={setMethod} options={[
                    { value: 'Cash', label: 'Cash', icon: <Banknote /> }, { value: 'Upi', label: 'UPI', icon: <Smartphone /> }, { value: 'Bank', label: 'Bank', icon: <Landmark /> }]} />
                </div>
              )}
              {sale && pay === 'full' && method === 'Cash' && total > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <Input type="number" min={0} step="0.01" aria-label="Cash given by customer" placeholder="Cash given (optional)" value={cashGiven} onChange={(e) => setCashGiven(e.target.value)} className="w-44" />
                  {Number(cashGiven) > 0 && (
                    <span className={cn('ml-auto text-[13px] font-bold', Number(cashGiven) < total && 'text-danger')}>
                      {Number(cashGiven) < total ? `Short ${formatMoney(total - Number(cashGiven))}` : `Return ${formatMoney(Number(cashGiven) - total)}`}
                    </span>
                  )}
                </div>
              )}
              {due > 0 && <p className="m-0 mt-2 text-[12.5px] font-semibold text-warning">{formatMoney(due)} will be due.</p>}
              <Input aria-label="Note" placeholder="Note (optional)" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className="mt-3" />
              {problem && lines.length > 0 && <p role="alert" className="m-0 mt-2 text-[12.5px] text-danger">{problem}</p>}
              <Button type="submit" className="mt-3 w-full" leftIcon={<Check />} loading={save.isPending} disabled={!!problem}>
                Save {words.one.toLowerCase()}{lines.length > 0 && ` · ${formatMoney(total)}`}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </>
  )
}

function Label({ children }: { children: ReactNode }) {
  return <div className="mb-1.5 text-[12px] font-semibold">{children}</div>
}

/** One-tap buttons in place of a dropdown. */
function Choice<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; icon?: ReactNode }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn('flex items-center justify-center gap-1.5 rounded-sm border px-2 py-2 text-[12.8px] font-semibold [&_svg]:size-4',
            value === o.value ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-line-strong text-fg-muted hover:bg-sunken')}>
          {o.icon}{o.label}
        </button>
      ))}
    </div>
  )
}
