import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Banknote, Boxes, IndianRupee, Landmark, Plus, ReceiptText, TrendingUp } from 'lucide-react'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatCard } from '@/components/ui/StatCard'
import { useStock, useStockSummary } from '@/features/inventory/api'
import { useMoney, useReport } from '@/features/money/api'
import { openExpense } from '@/features/money/forms'
import { useTrades } from '@/features/trade/api'
import { addDays, formatMoney, formatQty, todayYmd } from '@/lib/format'
import { SalesChart } from './SalesChart'

export function DashboardPage() {
  const { user, workspace } = useAuth()
  const navigate = useNavigate()
  const today = todayYmd()
  const day = useReport(today, today).data
  const month = useReport(today.slice(0, 8) + '01', today).data
  const fortnight = useReport(addDays(today, -13), today)
  const money = useMoney().data
  const stock = useStockSummary().data
  const low = useStock({ pageNumber: 1, pageSize: 5, search: '', filter: 'low' }).data?.data ?? []
  const sales = useTrades('sale', { pageNumber: 1, pageSize: 5, search: '', status: 'all' }).data?.data ?? []

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 mb-1 text-[22px] font-bold tracking-tight">Hello, {user?.firstName ?? '…'}</h1>
          <p className="m-0 text-[13.5px] text-fg-muted">Here is how <b>{workspace?.name}</b> is doing.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button leftIcon={<Plus />} onClick={() => navigate('/sales/new')}>New sale</Button>
          <Button variant="secondary" leftIcon={<Plus />} onClick={() => navigate('/purchases/new')}>New purchase</Button>
          <Button variant="secondary" leftIcon={<ReceiptText />} onClick={() => openExpense()}>Add expense</Button>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<IndianRupee />} value={formatMoney(day?.sales)} label="Sales today" className="!p-4" />
        <StatCard icon={<IndianRupee />} tone="info" value={formatMoney(month?.sales)} label="Sales this month" className="!p-4" />
        <StatCard icon={<ReceiptText />} tone="warning" value={formatMoney(month?.expenses)} label="Expenses this month" className="!p-4" />
        <StatCard icon={<TrendingUp />} tone={(month?.netProfit ?? 0) < 0 ? 'danger' : 'success'} value={formatMoney(month?.netProfit)} label="Net profit this month" className="!p-4" />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={<Banknote />} value={formatMoney(money?.cash)} label="Cash in hand" className="!p-4" />
        <StatCard icon={<Landmark />} tone="info" value={formatMoney(money?.bank)} label="Bank and UPI" className="!p-4" />
        <StatCard icon={<ArrowDownLeft />} tone="success" value={formatMoney(money?.customerDue)} label="To collect" className="!p-4" />
        <StatCard icon={<ArrowUpRight />} tone="danger" value={formatMoney(money?.supplierDue)} label="To pay" className="!p-4" />
      </div>

      <Card className="mb-4">
        <CardHeader title="Sales, last 14 days" />
        <CardBody>{fortnight.data ? <SalesChart days={fortnight.data.days} /> : <Skeleton className="h-44 w-full" />}</CardBody>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Recent sales" actions={<Link to="/sales" className="text-[12.5px] font-semibold text-brand-600">View all</Link>} />
          <CardBody>
            {!sales.length && <p className="m-0 text-[12.8px] text-fg-muted">No sales yet.</p>}
            {sales.map((s) => (
              <Link key={s.id} to={`/sales/${s.id}`} className="flex justify-between gap-3 border-b border-line py-2.5 text-[12.8px] last:border-0">
                <span><b>{s.number}</b> <span className="text-fg-muted">{s.partyName ?? 'Walk-in'}</span></span>
                <span className="tabular-nums">{s.isCancelled ? <span className="text-fg-subtle">Cancelled</span> : <b>{formatMoney(s.total)}</b>}</span>
              </Link>
            ))}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Low stock" subtitle={stock ? `${stock.low} low · ${stock.out} out · stock worth ${formatMoney(stock.stockValue)}` : undefined}
            actions={<Link to="/inventory/stock" className="text-[12.5px] font-semibold text-brand-600">Open stock</Link>} />
          <CardBody>
            {!low.length && <p className="m-0 flex items-center gap-2 text-[12.8px] text-fg-muted"><Boxes className="size-4" />Nothing is below its alert level.</p>}
            {low.map((r) => (
              <div key={r.itemVariantId} className="flex justify-between gap-3 border-b border-line py-2.5 text-[12.8px] last:border-0">
                <span className="flex items-center gap-2"><AlertTriangle className="size-3.5 text-warning" /><b>{r.itemName}</b> <span className="text-fg-muted">{r.variantName}</span></span>
                <span className="tabular-nums">{formatQty(r.quantity ?? 0)} {r.unit}</span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </>
  )
}
