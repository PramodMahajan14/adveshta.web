import { useState } from 'react'
import { IndianRupee, ReceiptText, ShoppingCart, TrendingUp } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Input } from '@/components/forms/controls'
import { Pills } from '@/components/ui/listTools'
import { StatCard } from '@/components/ui/StatCard'
import { TableCard } from '@/components/ui/TableCard'
import { addDays, formatDateShort, formatMoney, formatQty, todayYmd } from '@/lib/format'
import { useReport } from './api'

type Range = 'today' | 'week' | 'month' | 'last' | 'custom'

function rangeOf(range: Exclude<Range, 'custom'>): [string, string] {
  const today = todayYmd()
  const first = today.slice(0, 8) + '01'
  if (range === 'today') return [today, today]
  if (range === 'week') return [addDays(today, -6), today]
  if (range === 'month') return [first, today]
  const end = addDays(first, -1)
  return [end.slice(0, 8) + '01', end]
}

export function ReportsPage() {
  const [range, setRange] = useState<Range>('month')
  const [custom, setCustom] = useState<[string, string]>(rangeOf('month'))
  const [from, to] = range === 'custom' ? custom : rangeOf(range)
  const { data, isLoading, isError, refetch } = useReport(from, to)
  const state = { loading: isLoading, error: isError, onRetry: () => void refetch() }
  const days = (data?.days ?? []).filter((d) => d.sales || d.purchases || d.expenses).reverse()

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: 'Reports' }]} title="Reports" subtitle={`${formatDateShort(from)} to ${formatDateShort(to)}`} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Pills<Range> value={range} onChange={setRange}
          options={[{ value: 'today', label: 'Today' }, { value: 'week', label: '7 days' }, { value: 'month', label: 'This month' }, { value: 'last', label: 'Last month' }, { value: 'custom', label: 'Choose dates' }]} />
        {range === 'custom' && (
          <div className="flex items-center gap-2 text-[12.5px]">
            <Input type="date" aria-label="From" value={custom[0]} onChange={(e) => setCustom([e.target.value, custom[1]])} className="w-40" />
            to
            <Input type="date" aria-label="To" value={custom[1]} onChange={(e) => setCustom([custom[0], e.target.value])} className="w-40" />
          </div>
        )}
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<IndianRupee />} value={formatMoney(data?.sales)} label="Sales" className="!p-4" />
        <StatCard icon={<ShoppingCart />} tone="info" value={formatMoney(data?.purchases)} label="Purchases" className="!p-4" />
        <StatCard icon={<ReceiptText />} tone="warning" value={formatMoney(data?.expenses)} label="Expenses" className="!p-4" />
        <StatCard icon={<TrendingUp />} tone={(data?.netProfit ?? 0) < 0 ? 'danger' : 'success'} value={formatMoney(data?.netProfit)} label={`Net profit · gross ${formatMoney(data?.grossProfit)}`} className="!p-4" />
      </div>
      {!!data?.unknownCostSales && (
        <p className="m-0 mb-4 rounded-md bg-warning-soft px-4 py-2.5 text-[12.6px]">
          Sales of {formatMoney(data.unknownCostSales)} are left out of profit because no purchase cost was entered for those products.
        </p>
      )}
      <TableCard title="Day by day" {...state} empty={!days.length} emptyText="No activity in these dates"
        columns={[{ label: 'Date' }, { label: 'Sales', right: true }, { label: 'Purchases', right: true }, { label: 'Expenses', right: true }, { label: 'Profit', right: true }]}>
        {days.map((d) => (
          <tr key={d.date}>
            <td className="whitespace-nowrap font-semibold">{formatDateShort(d.date)}</td>
            <td className="text-right tabular-nums">{formatMoney(d.sales)}</td>
            <td className="text-right tabular-nums">{formatMoney(d.purchases)}</td>
            <td className="text-right tabular-nums">{formatMoney(d.expenses)}</td>
            <td className={`text-right font-semibold tabular-nums ${d.profit < 0 ? 'text-danger' : ''}`}>{formatMoney(d.profit)}</td>
          </tr>
        ))}
      </TableCard>
      <div className="mt-4 grid items-start gap-4 xl:grid-cols-2">
        <TableCard title="Best selling products" {...state} empty={!data?.topProducts.length} emptyText="No sales in these dates"
          columns={[{ label: 'Product' }, { label: 'Sold', right: true }, { label: 'Amount', right: true }]}>
          {data?.topProducts.map((p) => (
            <tr key={p.itemVariantId}><td className="font-semibold">{p.name}</td><td className="text-right tabular-nums">{formatQty(p.quantity)} {p.unit}</td><td className="text-right tabular-nums">{formatMoney(p.amount)}</td></tr>
          ))}
        </TableCard>
        <TableCard title="Expenses by category" {...state} empty={!data?.expensesByCategory.length} emptyText="No expenses in these dates"
          columns={[{ label: 'Category' }, { label: 'Amount', right: true }]}>
          {data?.expensesByCategory.map((c) => (
            <tr key={c.category}><td className="font-semibold">{c.category}</td><td className="text-right tabular-nums">{formatMoney(c.amount)}</td></tr>
          ))}
        </TableCard>
      </div>
    </>
  )
}
