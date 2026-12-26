import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ApiEnvelope } from '@/auth/types'
import { api, unwrap } from '@/lib/api/client'
import { useAction } from '@/lib/api/useAction'
import type { PayMethod } from '@/features/trade/api'

export interface PartyDue { partyId: string; name: string; phone: string | null; due: number }
export interface MoneyEntry { date: string; title: string; method: PayMethod; amount: number; note: string }
export interface Money { cash: number; bank: number; customerDue: number; supplierDue: number; customers: PartyDue[]; suppliers: PartyDue[]; recent: MoneyEntry[] }
export interface Report {
  sales: number; purchases: number; expenses: number; grossProfit: number; netProfit: number; unknownCostSales: number
  days: { date: string; sales: number; purchases: number; expenses: number; profit: number }[]
  topProducts: { itemVariantId: string; name: string; unit: string; quantity: number; amount: number }[]
  expensesByCategory: { category: string; amount: number }[]
}
export interface Expense { id: string; category: string; amount: number; method: PayMethod; date: string; note: string; isActive: boolean }
export interface ExpenseInput { category: string; amount: number; method: number; date: string; note: string }

export const useMoney = () => useQuery({ queryKey: ['money'], queryFn: async () => unwrap(await api.get<ApiEnvelope<Money>>('/api/money')) })

export const useReport = (from: string, to: string) =>
  useQuery({
    queryKey: ['report', from, to],
    enabled: !!from && !!to && from <= to,
    placeholderData: keepPreviousData,
    queryFn: async () => unwrap(await api.get<ApiEnvelope<Report>>('/api/money/report', { params: { from, to } })),
  })

export const useExpenses = (params: { pageNumber: number; pageSize: number; search: string; isActive: boolean }) =>
  useQuery({
    queryKey: ['expense', params],
    placeholderData: keepPreviousData,
    queryFn: async () => unwrap(await api.get<ApiEnvelope<{ data: Expense[]; totalPages: number; totalCount: number }>>('/api/expense/list', { params })),
  })

export const useSaveExpense = (id: string | undefined, onDone: () => void) =>
  useAction<ExpenseInput>((v) => (id ? api.put(`/api/expense/${id}`, v) : api.post('/api/expense', v)), onDone)
export const useExpenseStatus = () => useAction<{ id: string; isActive: boolean }>((v) => api.delete(`/api/expense/delete/${v.id}?isActive=${v.isActive}`))
export const useAddMoney = (onDone: () => void) =>
  useAction<{ direction: number; method: number; amount: number; date: string; note: string }>((v) => api.post('/api/money', v), onDone)
