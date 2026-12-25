import { useMutation, useQuery, useQueryClient, keepPreviousData, type QueryKey } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, unwrap } from '@/lib/api/client'
import { getErrorMessage } from '@/lib/api/errors'
import type { ApiEnvelope } from '@/auth/types'
import { queryKeys } from '@/lib/QueryKeys'

/* ═══ Contract expected from Adveshta.Api ═════════════════════════════════════════════════════════
   Same routes and payload shapes as marco.pms.api's inventory masters (so the screens match the
   reference field-for-field). Every list is server-paged:
     GET  {list}?pageSize&pageNumber&searchString&isActive[&itemId]  →  envelope.data = { data: Row[], totalPages, totalEntities }
     POST {create}   PUT {edit}/{id}   DELETE {remove}/{id}?isActive=<target state>  (soft delete / restore)
   ════════════════════════════════════════════════════════════════════════════════════════════════ */

export interface Ref { id?: string; name?: string; symbol?: string }

export interface Category { id: string; name: string; description: string; isActive: boolean }
export interface CategoryInput { name: string; description: string }

export interface ItemType { id: string; name: string; description: string; itemCategory?: Ref; isActive: boolean }
export interface ItemTypeInput { name: string; description: string; itemCategoryId: string }

export interface Item {
  id: string; code: string; name: string; description: string; descriptionURL?: string
  itemCategory?: Ref; services?: { id?: string; serviceId?: string; isActive?: boolean; service?: Ref; name?: string }[]
  variantCount?: number; isActive: boolean
}
/** services: ids on create; on edit the form sends the full link list (existing links flipped via isActive + new ones). */
export interface ItemInput { name: string; itemCategoryId: string; description: string; descriptionURL: string; code: string }

export interface VariantAttribute { itemAttributeId: string; value?: string }
export interface VariantManufacturer {
  manufacturerId?: string; manufacturer?: Ref; model: string; isActive: boolean; isDiscontinued: boolean
  primaryToSecondaryUnitRate: number; attributes?: (VariantAttribute & { itemAttribute?: Ref })[]
}
export interface Variant {
  id: string; code?: string; name: string; item?: Ref & { code?: string }; itemCategory?: Ref
  primaryUnit?: Ref; secondaryUnit?: Ref; hazardousType?: Ref; hsnCode?: string; isTaxable?: boolean
  manufacturers?: VariantManufacturer[]; isActive: boolean
}
export interface VariantInput {
  itemId: string; name: string; itemCategoryId: string; primaryUnitId: string; secondaryUnitId: string
  hazardousTypeId: string; hsnCode: string; isTaxable: boolean
  manufacturers: { manufacturerId: string; model: string; isActive: boolean; isDiscontinued: boolean; primaryToSecondaryUnitRate: number; attributes: VariantAttribute[] }[]
}

/* ── Paged list plumbing ──────────────────────────────────────────────────────────────────────── */
export interface ListResult<T> { rows: T[]; totalPages: number; totalEntities: number }
export interface ListParams { pageSize: number; pageNumber: number; search?: string; isActive?: boolean; itemId?: string }

type Paged<T> = { data?: T[]; totalPages?: number; totalEntities?: number } | T[]
function toListResult<T>(payload: Paged<T> | undefined): ListResult<T> {
  if (Array.isArray(payload)) return { rows: payload, totalPages: 1, totalEntities: payload.length }
  return { rows: payload?.data ?? [], totalPages: payload?.totalPages ?? 0, totalEntities: payload?.totalEntities ?? 0 }
}

interface Routes { list: string; create: string; edit: (id: string) => string; remove: (id: string) => string; detail?: (id: string) => string }

function createMaster<T extends { id: string }, P extends object>(label: string, r: Routes) {
  const key = ['product', label] as const
  const refresh = (qc: ReturnType<typeof useQueryClient>) => qc.invalidateQueries({ queryKey: ['product'] })
  const fail = (e: unknown) => toast.error(getErrorMessage(e))
  return {
    useList: (p: ListParams) =>
      useQuery({
        queryKey: [...key, 'list', p],
        placeholderData: (prev) => prev,
        queryFn: async () => toListResult(unwrap(await api.get<ApiEnvelope<Paged<T>>>(r.list, { params: p }))),
      }),
    useDetail: (id?: string) =>
      useQuery({
        queryKey: [...key, 'detail', id],
        enabled: !!id && !!r.detail,
        staleTime: 0,
        queryFn: async () => unwrap(await api.get<ApiEnvelope<T>>(r.detail!(id!))),
      }),
    useCreate: (onDone?: () => void) => {
      const qc = useQueryClient()
      return useMutation({
        mutationFn: async (payload: P) => unwrap(await api.post<ApiEnvelope<T>>(r.create, payload)),
        onSuccess: () => { void refresh(qc); toast.success(`${label} created successfully.`); onDone?.() },
        onError: fail,
      })
    },
    useUpdate: (onDone?: () => void) => {
      const qc = useQueryClient()
      return useMutation({
        mutationFn: async ({ id, payload }: { id: string; payload: P }) => unwrap(await api.put<ApiEnvelope<T>>(r.edit(id), payload)),
        onSuccess: () => { void refresh(qc); toast.success(`${label} updated successfully.`); onDone?.() },
        onError: fail,
      })
    },
    /** Soft delete / restore: `isActive` is the state the row should end up in. */
    useSetStatus: () => {
      const qc = useQueryClient()
      return useMutation({
        mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => { await api.delete(`${r.remove(id)}?isActive=${isActive}`) },
        onSuccess: (_d, v) => { void refresh(qc); toast.success(`${label} ${v.isActive ? 'restored' : 'deleted'} successfully.`) },
        onError: fail,
      })
    },
  }
}

export const categoriesApi = createMaster<Category, CategoryInput>('Item Category', {
  list: '/api/product/item-categories', create: '/api/product/item-category',
  edit: (id) => `/api/product/item-category/${id}`, remove: (id) => `/api/item-category/delete/${id}`,
})
export const itemTypesApi = createMaster<ItemType, ItemTypeInput>('Item Type', {
  list: '/api/item-type/list', create: '/api/item-type/create',
  edit: (id) => `/api/item-type/edit/${id}`, remove: (id) => `/api/item-type/delete/${id}`,
})
export const itemsApi = createMaster<Item, ItemInput>('Item Master', {
  list: `/api/product/items`,

  create: '/api/product/item', detail: (id) => `/api/Item/details/${id}`,
  edit: (id) => `/api/product/item/${id}`, remove: (id) => `/api/Item/delete/${id}`,
})
export const variantsApi = createMaster<Variant, VariantInput>('Item Variant', {
  list: '/api/Item/variant/list', create: '/api/Item/variant/create', detail: (id) => `/api/Item/variant/details/${id}`,
  edit: (id) => `/api/Item/variant/update/${id}`, remove: (id) => `/api/Item/variant/delete/${id}`,
})

/* ── Dropdown lookups ({id, name}[] each) ─────────────────────────────────────────────────────── */

export interface Option {
  value: string
  label: string
}

function useLookup(
  queryKey: QueryKey,
  path: string,
  label: (r: Record<string, string>) => string = (r) => r.name
) {
  return useQuery({
    queryKey,
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Option[]> => {
      const body = unwrap(await api.get<ApiEnvelope<Paged<Record<string, string>>>>(path))
      return toListResult(body).rows.map((r) => ({
        value: String(r.id),
        label: label(r),
      }))
    },
  })
}

export const useCategoryOptions = (search?: string) => {
  const path = search?.trim()
    ? `/api/dropdown/item-category?search=${encodeURIComponent(search.trim())}`
    : '/api/dropdown/item-category'

  return useLookup(queryKeys.dropdowns.itemCategory(search), path)
}

export const useItemOptions = () =>
  useLookup(['items'], '/api/Item/dropdown')

export const useUnitOptions = () =>
  useLookup(['units'], '/api/master/unit/list', (r) =>
    r.symbol ? `${r.name} (${r.symbol})` : r.name
  )

export const useHazardousOptions = () =>
  useLookup(['hazardous'], '/api/Master/hazardous-type/dropdown')

export const useManufacturerOptions = () =>
  useLookup(['manufacturers'], '/api/manufacturer/list/dropdown')

export const useAttributeOptions = () =>
  useLookup(['attributes'], '/api/item-attribute/list/dropdown', (r) => r.specName ?? r.name)

export const useServiceOptions = () =>
  useLookup(['services'], '/api/Master/service/list')
