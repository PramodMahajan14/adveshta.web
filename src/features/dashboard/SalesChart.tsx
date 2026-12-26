import { useState } from 'react'
import { formatDateShort, formatMoney } from '@/lib/format'

/** One series, so no legend: the card title names it. Reports has the same numbers as a table. */
export function SalesChart({ days }: { days: { date: string; sales: number }[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(1, ...days.map((d) => d.sales))
  const shown = active == null ? null : days[active]

  return (
    <div>
      <div className="mb-2 flex justify-between text-[12px] text-fg-muted">
        <span>{shown ? `${formatDateShort(shown.date)}: ` : 'Highest day: '}<b className="text-fg">{formatMoney(shown ? shown.sales : Math.max(0, ...days.map((d) => d.sales)))}</b></span>
      </div>
      <div className="flex h-44 items-end gap-0.5 border-b border-line" onMouseLeave={() => setActive(null)}>
        {days.map((d, i) => (
          <button key={d.date} type="button" aria-label={`${formatDateShort(d.date)}: ${formatMoney(d.sales)}`} title={`${formatDateShort(d.date)}: ${formatMoney(d.sales)}`}
            onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} className="flex h-full flex-1 cursor-default items-end justify-center">
            <span className={`w-full max-w-6 rounded-t-[4px] ${active === i ? 'bg-brand-700' : 'bg-brand-500'}`} style={{ height: d.sales ? `max(3px, ${(d.sales / max) * 100}%)` : 0 }} />
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-fg-subtle">
        <span>{days[0] && formatDateShort(days[0].date)}</span><span>{days.at(-1) && formatDateShort(days.at(-1)!.date)}</span>
      </div>
    </div>
  )
}
