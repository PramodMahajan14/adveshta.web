import { ArrowDownLeft, ArrowUpRight, Banknote, Landmark, Plus } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { StatCard } from '@/components/ui/StatCard'
import { TableCard } from '@/components/ui/TableCard'
import { openPayment } from '@/features/trade/PaymentForm'
import type { Kind } from '@/features/trade/api'
import { formatDateShort, formatMoney } from '@/lib/format'
import { useMoney, type PartyDue } from './api'
import { openMoney } from './forms'

export function MoneyPage() {
  const { data, isLoading, isError, refetch } = useMoney()
  const state = { loading: isLoading, error: isError, onRetry: () => void refetch() }

  const dues = (title: string, kind: Kind, rows: PartyDue[]) => (
    <TableCard title={title} {...state} empty={!rows.length} emptyText="Nothing is due"
      columns={[{ label: 'Name' }, { label: 'Due', right: true }, { label: 'Action', right: true }]}>
      {rows.map((r) => (
        <tr key={r.partyId}>
          <td><b>{r.name}</b><div className="text-[11.5px] text-fg-subtle">{r.phone}</div></td>
          <td className="text-right font-semibold tabular-nums">{formatMoney(r.due)}</td>
          <td className="text-right"><Button size="sm" variant="secondary" onClick={() => openPayment(kind, { partyId: r.partyId, title: r.name, due: r.due })}>{kind === 'sale' ? 'Receive' : 'Pay'}</Button></td>
        </tr>
      ))}
    </TableCard>
  )

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: 'Money' }]} title="Money" subtitle="Cash, bank and who owes whom."
        actions={<Button leftIcon={<Plus />} onClick={openMoney}>Add or take money</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<Banknote />} value={formatMoney(data?.cash)} label="Cash in hand" className="!p-4" />
        <StatCard icon={<Landmark />} tone="info" value={formatMoney(data?.bank)} label="Bank and UPI" className="!p-4" />
        <StatCard icon={<ArrowDownLeft />} tone="success" value={formatMoney(data?.customerDue)} label="Customers owe you" className="!p-4" />
        <StatCard icon={<ArrowUpRight />} tone="danger" value={formatMoney(data?.supplierDue)} label="You owe suppliers" className="!p-4" />
      </div>
      <div className="mb-4 grid items-start gap-4 xl:grid-cols-2">
        {dues('Customer dues', 'sale', data?.customers ?? [])}
        {dues('Supplier dues', 'purchase', data?.suppliers ?? [])}
      </div>
      <TableCard title="Recent money in and out" subtitle="Latest 50" {...state} empty={!data?.recent.length} emptyText="No money has moved yet"
        columns={[{ label: 'Date' }, { label: 'Details' }, { label: 'Method' }, { label: 'Amount', right: true }]}>
        {data?.recent.map((r, i) => (
          <tr key={i}>
            <td className="whitespace-nowrap">{formatDateShort(r.date)}</td>
            <td><b>{r.title}</b><div className="text-[11.5px] text-fg-subtle">{r.note}</div></td>
            <td>{r.method === 'Upi' ? 'UPI' : r.method}</td>
            <td className={`text-right font-semibold tabular-nums ${r.amount < 0 ? 'text-danger' : 'text-success'}`}>{r.amount > 0 ? '+' : ''}{formatMoney(r.amount)}</td>
          </tr>
        ))}
      </TableCard>
    </>
  )
}
