import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ApiEnvelope } from '@/auth/types'
import { api, unwrap } from '@/lib/api/client'
import { getErrorMessage } from '@/lib/api/errors'

/* Mirrors Adveshta.Model/DTO/Inventory/StockDtos.cs. Quantities are in the variant's primary unit. */

export interface StockRow {
  itemVariantId: string; itemId: string; itemName: string; variantName: string; code: string; unit: string
  sellingPrice: number | null
  /** null until any stock has been entered. */
  quantity: number | null
  minimumStock: number; isLow: boolean
}
export interface StockMovement { id: string; type: 'Opening' | 'Adjustment' | 'Purchase' | 'Sale' | 'PurchaseCancelled' | 'SaleCancelled'; quantity: number; balanceAfter: number; unitCost: number | null; note: string; createdAt: string }
export const movementTitle = (m: StockMovement) =>
  m.type === 'Opening' ? 'Opening stock' : m.type === 'Adjustment' ? m.note : m.type === 'Purchase' ? `Bought · ${m.note}` : m.type === 'Sale' ? `Sold · ${m.note}` : m.note

export type StockFilter = 'all' | 'low' | 'out' | 'none'
export type StockSort = 'product' | 'quantity' | 'price'
export interface StockSummary { variants: number; low: number; out: number; notEntered: number; stockValue: number }

export const useStockSummary = () =>
  useQuery({
    queryKey: ['stock', 'summary'],
    queryFn: async () => unwrap(await api.get<ApiEnvelope<StockSummary>>('/api/inventory/stock/summary')),
  })

export const useStock = (params: { pageNumber: number; pageSize: number; search: string; filter: StockFilter; sort?: StockSort; desc?: boolean }) =>
  useQuery({
    queryKey: ['stock', 'list', params],
    placeholderData: keepPreviousData,
    queryFn: async () => unwrap(await api.get<ApiEnvelope<{ data: StockRow[]; totalPages: number; totalCount: number }>>('/api/inventory/stock', { params })),
  })

export const useStockHistory = (variantId: string) =>
  useQuery({
    queryKey: ['stock', 'history', variantId],
    queryFn: async () => unwrap(await api.get<ApiEnvelope<StockMovement[]>>(`/api/inventory/stock/${variantId}/history`)),
  })

function useStockAction<T>(run: (v: T) => Promise<{ data: ApiEnvelope<unknown> }>, onDone: () => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: T) => (await run(v)).data,
    onSuccess: ({ message }) => {
      // Stock and price also show on the item details page.
      void qc.invalidateQueries({ queryKey: ['stock'] })
      void qc.invalidateQueries({ queryKey: ['product'] })
      toast.success(message)
      onDone()
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  })
}

export const useOpeningStock = (onDone: () => void) =>
  useStockAction((rows: { itemVariantId: string; quantity: number; unitCost: number | null }[]) => api.post('/api/inventory/opening-stock', { rows }), onDone)

export const useAdjustStock = (onDone: () => void) =>
  useStockAction((v: { itemVariantId: string; countedQuantity: number; reason: string }) => api.post('/api/inventory/adjustment', v), onDone)

export const useSetPrice = (variantId: string, onDone: () => void) =>
  useStockAction((price: number) => api.put(`/api/inventory/price/${variantId}`, { price }), onDone)

export const useSetMinimum = (variantId: string, onDone: () => void) =>
  useStockAction((minimumStock: number) => api.put(`/api/inventory/minimum/${variantId}`, { minimumStock }), onDone)
