import { useNavigate, useParams } from 'react-router-dom'
import { Ban, IndianRupee, Printer } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatDateShort, formatMoney, formatQty } from '@/lib/format'
import { confirm } from '@/store/useConfirmStore'
import { useCancelTrade, useTrade, WORDS, type Kind } from './api'
import { openPayment } from './PaymentForm'
import { statusBadge } from './TradePage'

export function TradeDetailsPage({ kind }: { kind: Kind }) {
  const words = WORDS[kind]
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: doc, isLoading } = useTrade(kind, id)
  const { mutateAsync: cancel } = useCancelTrade(kind)

  if (isLoading) return <Skeleton className="h-64 w-full" />
  if (!doc) return <Card className="p-8 text-center"><p className="m-0 mb-4 text-fg-muted">This could not be loaded.</p><Button variant="secondary" onClick={() => navigate(words.path)}>Back to {words.list.toLowerCase()}</Button></Card>

  const askCancel = () =>
    confirm({
      title: `Cancel ${doc.number}`,
      message: `Stock will be ${kind === 'sale' ? 'added back' : 'removed'} and its payments cancelled. This can't be undone.`,
      confirmLabel: 'Cancel it',
      tone: 'danger',
      onConfirm: async () => { await cancel(doc.id).catch(() => undefined) },
    })
  const total = (label: string, value: number, strong = false) => (
    <div className={strong ? 'flex justify-between border-t border-line pt-2 text-[15px] font-bold' : 'flex justify-between'}><span className={strong ? '' : 'text-fg-muted'}>{label}</span><span className="tabular-nums">{formatMoney(value)}</span></div>
  )

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: words.list, to: words.path }, { label: doc.number }]} />
      <div className="mb-3 flex flex-wrap justify-end gap-2 print:hidden">
        {doc.due > 0 && <Button leftIcon={<IndianRupee />} onClick={() => openPayment(kind, { documentId: doc.id, title: `${doc.number} · ${doc.partyName}`, due: doc.due })}>{words.pay}</Button>}
        <Button variant="secondary" leftIcon={<Printer />} onClick={() => window.print()}>Print</Button>
        {!doc.isCancelled && <Button variant="secondary" leftIcon={<Ban />} onClick={askCancel}>Cancel {words.one.toLowerCase()}</Button>}
      </div>

      <Card id="print-area" className="mx-auto max-w-[860px] p-6 max-sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <div>
            <h1 className="m-0 text-[20px] font-bold">{doc.businessName}</h1>
            <p className="m-0 text-[13px] text-fg-muted">{words.doc}</p>
          </div>
          <div className="text-right text-[13px]">
            <div className="text-[17px] font-bold">{doc.number}</div>
            <div className="text-fg-muted">{formatDateShort(doc.date)}{doc.referenceNo && ` · Ref ${doc.referenceNo}`}</div>
            <div className="mt-1">{statusBadge(doc)}</div>
          </div>
        </div>
        <div className="py-3 text-[13px]">
          <div className="text-[11px] font-bold uppercase text-fg-subtle">{words.party}</div>
          <div className="font-semibold">{doc.partyName ?? 'Walk-in customer'}</div>
          <div className="text-fg-muted">{[doc.partyPhone, doc.partyGstin && `GSTIN ${doc.partyGstin}`].filter(Boolean).join(' · ')}</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[12.8px]">
            <thead className="bg-sunken"><tr className="text-left text-[11px] uppercase text-fg-subtle"><th className="px-3 py-2.5">Product</th><th className="px-3 py-2.5 text-right">Quantity</th><th className="px-3 py-2.5 text-right">Price</th><th className="px-3 py-2.5 text-right">Amount</th></tr></thead>
            <tbody>
              {doc.lines.map((l) => (
                <tr key={l.itemVariantId} className="border-t border-line">
                  <td className="px-3 py-2.5"><b>{l.itemName} · {l.variantName}</b><div className="text-[11.5px] text-fg-subtle">{l.code}</div></td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatQty(l.quantity)} {l.unit}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatMoney(l.unitPrice)}</td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{formatMoney(l.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ml-auto mt-4 flex max-w-[280px] flex-col gap-1.5 text-[13px]">
          {total('Subtotal', doc.subTotal)}
          {doc.discount > 0 && total('Discount', -doc.discount)}
          {total('Total', doc.total, true)}
          {!doc.isCancelled && total(words.paid, doc.paid)}
          {!doc.isCancelled && total('Due', doc.due)}
        </div>
        {doc.note && <p className="m-0 mt-4 text-[12.8px] text-fg-muted">Note: {doc.note}</p>}
        {doc.payments.length > 0 && (
          <div className="mt-5 border-t border-line pt-3 print:hidden">
            <div className="mb-1 text-[11px] font-bold uppercase text-fg-subtle">Payments</div>
            {doc.payments.map((p) => (
              <div key={p.id} className={`flex justify-between py-1 text-[12.8px] ${p.isCancelled ? 'text-fg-subtle line-through' : ''}`}>
                <span>{formatDateShort(p.date)} · {p.method === 'Upi' ? 'UPI' : p.method}{p.note && ` · ${p.note}`}</span><b className="tabular-nums">{formatMoney(p.amount)}</b>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  )
}
