import { Boxes, ChartColumn, ReceiptIndianRupee, ReceiptText, ShoppingCart, Wallet, Building2, Contact, LayoutGrid, Package, Settings, Users, type LucideIcon } from 'lucide-react'

export interface NavLeaf { key: string; label: string; to: string }
export interface NavItem { key: string; label: string; icon: LucideIcon; to?: string; children?: NavLeaf[] }
export interface NavGroup { label?: string; items: NavItem[] }

export const NAV: NavGroup[] = [
  { items: [{ key: 'dashboard', label: 'Dashboard', icon: LayoutGrid, to: '/dashboard' }] },
  { label: 'Trade', items: [{ key: 'sales', label: 'Sales', icon: ReceiptIndianRupee, to: '/sales' }, { key: 'purchases', label: 'Purchases', icon: ShoppingCart, to: '/purchases' }] },
  { label: 'Inventory', items: [{ key: 'items', label: 'Products', icon: Package, to: '/products/items' }, { key: 'stock', label: 'Stock', icon: Boxes, to: '/inventory/stock' }] },
  { label: 'Finance', items: [{ key: 'money', label: 'Money', icon: Wallet, to: '/money' }, { key: 'expenses', label: 'Expenses', icon: ReceiptText, to: '/expenses' }, { key: 'reports', label: 'Reports', icon: ChartColumn, to: '/reports' }] },
  { label: 'Business', items: [{ key: 'parties', label: 'Parties', icon: Contact, to: '/parties' }] },
  { label: 'People', items: [{ key: 'employees', label: 'Employees', icon: Users, to: '/employees' }] },
  { label: 'Organization', items: [{ key: 'business-setup', label: 'Business Setup', icon: Building2, to: '/onboarding' }] },
  { items: [{ key: 'settings', label: 'Settings', icon: Settings, to: '/settings' }] },
]

export function activeKeysForPath(
  groups: NavGroup[],
  pathname: string,
): { itemKey?: string; leafKey?: string } {
  for (const group of groups) {
    for (const item of group.items) {
      if (item.to && (pathname === item.to || pathname.startsWith(item.to + '/'))) {
        return { itemKey: item.key }
      }
      const leaf = item.children?.find(
        (c) => pathname === c.to || pathname.startsWith(c.to + '/'),
      )
      if (leaf) return { itemKey: item.key, leafKey: leaf.key }
    }
  }
  return {}
}

export interface AutoCrumb {
  label: string
  to?: string
}

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Breadcrumb for pages that don't publish their own: Home / section / page (+ New / Edit / Details
 *  for a deeper route), derived from the app menu so it works for every page without per-page code. */
export function crumbsForPath(groups: NavGroup[], pathname: string): AutoCrumb[] {
  const path = pathname.replace(/\/+$/, '') || '/'
  const home: AutoCrumb = { label: 'Home', to: '/dashboard' }
  if (path === '/' || path === '/dashboard') return [{ label: 'Dashboard' }]

  // Longest matching menu link wins (so /projects/office beats /projects).
  let best: { section?: string; label: string; to: string } | null = null
  for (const group of groups) {
    for (const item of group.items) {
      const candidates = item.children
        ? item.children.map((c) => ({ section: item.label, label: c.label, to: c.to }))
        : item.to
          ? [{ section: undefined, label: item.label, to: item.to }]
          : []
      for (const c of candidates) {
        if (!c.to || c.to === '#') continue
        if ((path === c.to || path.startsWith(c.to + '/')) && (!best || c.to.length > best.to.length)) best = c
      }
    }
  }

  const trail: AutoCrumb[] = [home]
  if (best) {
    if (best.section && best.section !== best.label) trail.push({ label: best.section })
    const rest = path.slice(best.to.length).split('/').filter(Boolean)
    trail.push({ label: best.label, to: rest.length ? best.to : undefined })
    if (rest.length) {
      const last = rest[rest.length - 1]
      const label = last === 'new' ? 'New' : last === 'edit' ? 'Edit' : GUID.test(last) || rest.length === 1 ? 'Details' : last
      trail.push({ label: label.charAt(0).toUpperCase() + label.slice(1) })
    }
    return trail
  }

  // Not in the menu: title-case the last path segment.
  const seg = path.split('/').filter(Boolean).pop() ?? ''
  const label = seg.replace(/[-_]/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase())
  return label ? [home, { label }] : [home]
}
