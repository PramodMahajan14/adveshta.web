import { useState } from 'react'

/** Which table rows are open. */
export function useExpandedRows() {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  const toggle = (id: string) => setOpen((ids) => {
    const next = new Set(ids)
    if (!next.delete(id)) next.add(id)
    return next
  })
  return { open, toggle, setOpen }
}
