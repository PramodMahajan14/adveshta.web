import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ApiEnvelope } from '@/auth/types'
import { api, unwrap } from '@/lib/api/client'
import { useAction } from '@/lib/api/useAction'
import { todayYmd } from '@/lib/format'

/* Mirrors Adveshta.Model/DTO/Trade/TradeDtos.cs */

export type Kind = 'sale' | 'purchase'
export type PayMethod = 'Cash' | 'Bank' | 'Upi'
export const METHODS: { value: PayMethod; label: string }[] = [{ value: 'Cash', label: 'Cash' }, { value: 'Upi', label: 'UPI' }, { value: 'Bank', label: 'Bank' }]
export const methodNumber: Record<PayMethod, number> = { Cash: 0, Bank: 1, Upi: 2 }

export const WORDS = {
  sale: { list: 'Sales', one: 'Sale', doc: 'Invoice', party: 'Customer', partyType: 'customer' as const, path: '/sales', paid: 'Received', pay: 'Receive payment' },
  purchase: { list: 'Purchases', one: 'Purchase', doc: 'Purchase bill', party: 'Supplier', partyType: 'supplier' as const, path: '/purchases', paid: 'Paid', pay: 'Pay supplier' },
}

export interface TradeRow { id: string; number: string; date: string; partyId: string | null; partyName: string | null; referenceNo: string; items: number; total: number; paid: number; due: number; isCancelled: boolean }
export interface TradeLine { itemVariantId: string; itemName: string; variantName: string; code: string; unit: string; quantity: number; unitPrice: number; amount: number }
export interface TradePayment { id: string; date: string; method: PayMethod; amount: number; note: string; isCancelled: boolean }
export interface Trade extends Omit<TradeRow, 'items'> { partyPhone: string | null; partyGstin: string | null; note: string; subTotal: number; discount: number; businessName: string; lines: TradeLine[]; payments: TradePayment[] }
export interface TradeInput { customerName: string; customerPhone: string; partyId: string | null; date: string; referenceNo: string; note: string; discount: number; paid: number; method: number; lines: { itemVariantId: string; quantity: number; unitPrice: number }[] }
export interface TradeSummary { today: number; month: number; due: number; dueCount: number }

export const useTrades = (kind: Kind, params: { pageNumber: number; pageSize: number; search: string; status: string }) =>
  useQuery({
    queryKey: ['trade', kind, 'list', params],
    placeholderData: keepPreviousData,
    queryFn: async () => unwrap(await api.get<ApiEnvelope<{ data: TradeRow[]; totalPages: number; totalCount: number }>>(`/api/${kind}/list`, { params })),
  })

export const useTradeSummary = (kind: Kind) =>
  useQuery({
    queryKey: ['trade', kind, 'summary', todayYmd()],
    queryFn: async () => unwrap(await api.get<ApiEnvelope<TradeSummary>>(`/api/${kind}/summary`, { params: { today: todayYmd() } })),
  })

export const useTrade = (kind: Kind, id: string) =>
  useQuery({ queryKey: ['trade', kind, id], queryFn: async () => unwrap(await api.get<ApiEnvelope<Trade>>(`/api/${kind}/${id}`)) })

export const useSaveTrade = (kind: Kind, onDone: (id: string) => void) => useAction<TradeInput, string>((v) => api.post(`/api/${kind}`, v), onDone)
export const useCancelTrade = (kind: Kind) => useAction<string>((id) => api.post(`/api/${kind}/${id}/cancel`))
export const usePay = (kind: Kind, onDone: () => void) =>
  useAction<{ documentId: string | null; partyId: string | null; amount: number; method: number; date: string; note: string }>((v) => api.post(`/api/${kind}/payment`, v), onDone)
