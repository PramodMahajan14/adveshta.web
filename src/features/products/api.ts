import { useMutation, useQuery, useQueryClient, keepPreviousData, type QueryKey } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, unwrap } from '@/lib/api/client'
import { getErrorMessage } from '@/lib/api/errors'
import type { ApiEnvelope } from '@/auth/types'
import { queryKeys } from '@/lib/QueryKeys'

/* ═══ Contract of Adveshta.Api ════════════════════════════════════════════════════════════════════
   Every list is server-paged:
     GET  {list}?pageSize&pageNumber&search&isActive[&itemId]  →  envelope.data = { data: Row[], totalPages, totalCount }
     POST {create}   PUT {edit}/{id}   DELETE {remove}/{id}?isActive=<target state>  (soft delete / restore)
   ════════════════════════════════════════════════════════════════════════════════════════════════ */

export interface Ref { id?: string; name?: string; symbol?: string }

export interface Category { id: string; name: string; description: string; isActive: boolean }
export interface CategoryInput { name: string; description: string }

export interface ItemType { id: string; name: string; description: string; itemCategory?: Ref; isActive: boolean }
export interface ItemTypeInput { name: string; description: string; itemCategoryId: string }

export interface Item {
  id: string; code: string; name: string; description: string; descriptionURL?: string
  itemCategory?: Ref
  variantCount?: number; isActive: boolean
}
export interface ItemInput { name: string; itemCategoryId: string; description: string; descriptionURL: string; code: string, profile: File | null }

export interface ItemAttribute { id: string; name: string; dataTypeId?: string; dataType?: string; allowableValues?: string | null; isActive: boolean }
export interface ItemAttributeInput { name: string; dataTypeId: string; allowableValues: string }

export interface Manufacturer { id: string; name: string; isActive: boolean }
export interface ManufacturerInput { name: string }

/** `isSystem`: a built-in unit shared by every organization, so it can't be changed. */
export interface Unit { id: string; name: string; symbol: string; description: string; unitType: string; isSystem: boolean; isActive: boolean }
export interface UnitInput { name: string; symbol: string; description: string; unitType: string }
export const UNIT_TYPES = ['Count', 'Weight', 'Volume', 'Length', 'Area', 'Time']

export interface VariantAttribute { itemAttributeId: string; value?: string }
export interface VariantManufacturer {
  manufacturerId?: string; manufacturer?: Ref; model: string; isActive: boolean; isDiscontinued: boolean
  primaryToSecondaryUnitRate: number; attributes?: (VariantAttribute & { itemAttribute?: Ref })[]
}
export interface Variant {
  id: string; code?: string; name: string; item?: Ref & { code?: string }; itemCategory?: Ref
  primaryUnit?: Ref; secondaryUnit?: Ref; hazardousType?: Ref; hsnCode?: string; isTaxable?: boolean
  manufacturers?: VariantManufacturer[]; isActive: boolean
  sellingPrice?: number | null; quantity?: number | null
}
export interface VariantInput {
  itemId: string; name: string; primaryUnitId: string; secondaryUnitId: string
  hazardousTypeId: string; hsnCode: string; isTaxable: boolean
  /** Text in the form; sent as a number or null. */
  sellingPrice: string
  manufacturers: { manufacturerId: string; model: string; isActive: boolean; isDiscontinued: boolean; primaryToSecondaryUnitRate: number; attributes: VariantAttribute[] }[]
}

/* ── Paged list plumbing ──────────────────────────────────────────────────────────────────────── */
export interface ListResult<T> { rows: T[]; totalPages: number; totalEntities: number }
export interface ListParams { pageSize: number; pageNumber: number; search?: string; isActive?: boolean; itemId?: string }

type Paged<T> = { data?: T[]; totalPages?: number; totalCount?: number } | T[]
function toListResult<T>(payload: Paged<T> | undefined): ListResult<T> {
  if (Array.isArray(payload)) return { rows: payload, totalPages: 1, totalEntities: payload.length }
  return { rows: payload?.data ?? [], totalPages: payload?.totalPages ?? 0, totalEntities: payload?.totalCount ?? 0 }
}

interface Routes { list: string; create: string; edit: (id: string) => string; remove: (id: string) => string; detail?: (id: string) => string }

function createMaster<T extends { id: string }, P extends object>(label: string, r: Routes) {
  const key = ['product', label] as const
  // A change to one master shows up in other lists and in the dropdowns.
  const refresh = (qc: ReturnType<typeof useQueryClient>) =>
    Promise.all([qc.invalidateQueries({ queryKey: ['product'] }), qc.invalidateQueries({ queryKey: ['dropdown'] }), qc.invalidateQueries({ queryKey: ['stock'] })])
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
        mutationFn: async (payload: P) => unwrap(await api.post<ApiEnvelope<string>>(r.create, payload)),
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

/** The routes every master follows: `{base}-list-name`, `{base}`, `{base}/{id}`, `{base}/delete/{id}`. */
const routes = (list: string, one: string): Routes => ({
  list, create: one,
  detail: (id) => `${one}/${id}`,
  edit: (id) => `${one}/${id}`,
  remove: (id) => `${one}/delete/${id}`,
})

export const categoriesApi = createMaster<Category, CategoryInput>('Item Category', {
  ...routes('/api/product/item-categories', '/api/product/item-category'), detail: undefined,
})
export const itemTypesApi = createMaster<ItemType, ItemTypeInput>('Item Type', {
  ...routes('/api/product/item-types', '/api/product/item-type'), detail: undefined,
})
export const itemsApi = createMaster<Item, ItemInput>('Item Master', routes('/api/product/items', '/api/product/item'))
export const variantsApi = createMaster<Variant, VariantInput>('Item Variant', routes('/api/product/variants', '/api/product/variant'))
export const attributesApi = createMaster<ItemAttribute, ItemAttributeInput>('Item Attribute', {
  ...routes('/api/product/attributes', '/api/product/attribute'), detail: undefined,
})
export const manufacturersApi = createMaster<Manufacturer, ManufacturerInput>('Manufacturer', {
  ...routes('/api/product/manufacturers', '/api/product/manufacturer'), detail: undefined,
})
export const unitsApi = createMaster<Unit, UnitInput>('Unit', {
  ...routes('/api/master/units', '/api/master/unit'), detail: undefined,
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

export const useItemOptions = () => useLookup(['dropdown', 'item'], '/api/dropdown/item')

export const useUnitOptions = () =>
  useLookup(['dropdown', 'unit'], '/api/dropdown/unit', (r) => (r.symbol ? `${r.name} (${r.symbol})` : r.name))

export const useHazardousOptions = () => useLookup(['dropdown', 'hazardous'], '/api/dropdown/hazardous-type')

export const useManufacturerOptions = () => useLookup(['dropdown', 'manufacturer'], '/api/dropdown/manufacturer')

export const useAttributeOptions = () => useLookup(['dropdown', 'attribute'], '/api/dropdown/item-attribute')

const ATTRIBUTE_DATA_TYPES = ['String', 'Integer', 'Decimal', 'Boolean', 'Date']

export const useDataTypeOptions = () =>
  useQuery({
    queryKey: ['dropdown', 'data-type'],
    staleTime: Infinity,
    queryFn: async (): Promise<Option[]> =>
      unwrap(await api.get<ApiEnvelope<{ id: string; name: string }[]>>('/api/master/data-types'))
        .filter((t) => ATTRIBUTE_DATA_TYPES.includes(t.name))
        .map((t) => ({ value: t.id, label: t.name })),
  })
