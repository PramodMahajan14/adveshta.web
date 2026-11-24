import { create } from 'zustand'
import type { Crumb } from '@/components/layout/PageHeader'

/** The current page's breadcrumb trail, published by PageHeader whenever a
 *  page renders one. Topbar reads it and shows the trail in place of its
 *  search box when a page has one, instead of each header needing its own
 *  copy of the same "Home / Section / Current page" crumbs. */
interface BreadcrumbState {
  crumbs: Crumb[]
  setCrumbs: (crumbs: Crumb[]) => void
  clearCrumbs: () => void
}

export const useBreadcrumbStore = create<BreadcrumbState>((set) => ({
  crumbs: [],
  setCrumbs: (crumbs) => set({ crumbs }),
  clearCrumbs: () => set({ crumbs: [] }),
}))
