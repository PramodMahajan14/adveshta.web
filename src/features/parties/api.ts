import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { ApiEnvelope } from '@/auth/types'
import { api, unwrap } from '@/lib/api/client'
import { useAction } from '@/lib/api/useAction'

/* Mirrors Adveshta.Model/DTO/Parties/PartyDtos.cs */

export interface Address { label: string; line1: string; city: string; state: string; pincode: string; isDefault: boolean }
export interface Contact { name: string; designation: string; phone: string; email: string }
export interface PartyRow { id: string; name: string; isCustomer: boolean; isSupplier: boolean; phone: string | null; email: string | null; city: string | null; isActive: boolean }
export interface Party extends Omit<PartyRow, 'city'> { gstin: string | null; addresses: Address[]; contacts: Contact[] }
export interface PartyInput { name: string; isCustomer: boolean; isSupplier: boolean; phone: string; email: string; gstin: string; addresses: Address[]; contacts: Contact[] }
export type PartyType = 'all' | 'customer' | 'supplier'

const URL = '/api/party'

export const useParties = (params: { pageNumber: number; pageSize: number; search: string; type: PartyType; isActive: boolean }) =>
  useQuery({
    queryKey: ['party', 'list', params],
    placeholderData: keepPreviousData,
    queryFn: async () => unwrap(await api.get<ApiEnvelope<{ data: PartyRow[]; totalPages: number; totalCount: number }>>(`${URL}/parties`, { params })),
  })

export const partyQuery = (id: string) => ({
  queryKey: ['party', 'detail', id],
  queryFn: async () => unwrap(await api.get<ApiEnvelope<Party>>(`${URL}/${id}`)),
})

export const useParty = (id?: string) => useQuery({ ...partyQuery(id ?? ''), enabled: !!id })

/** Returns the new or changed party's id to `onDone`. */
export const useSaveParty = (id: string | undefined, onDone: (id: string) => void) =>
  useAction<PartyInput, string>((v) => (id ? api.put(`${URL}/${id}`, v) : api.post(URL, v)), onDone)

export const usePartyStatus = () =>
  useAction<{ id: string; isActive: boolean }>((v) => api.delete(`${URL}/delete/${v.id}?isActive=${v.isActive}`))
