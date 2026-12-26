import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiEnvelope } from '@/auth/types'
import { api, unwrap } from '@/lib/api/client'
import { emptyAnswers, type OnboardingAnswers } from './schema'

/* Mirrors Adveshta.Model/DTO/Organization/OnboardingDtos.cs */

export interface Choice {
  code: string
  name: string
}

export interface OnboardingOptions {
  industries: Choice[]
  offeringTypes: Choice[]
  segments: Choice[]
  legalStructures: Choice[]
  operations: Choice[]
  teamSizes: Choice[]
  locationCounts: Choice[]
  warehouseCounts: Choice[]
  scales: Choice[]
  modules: Choice[]
}

export interface TemplateRef {
  code: string
  name: string
}

export interface Template extends TemplateRef {
  description: string
  modules: string[]
  /** `exists`: the organization already has one with this name, so it won't be added again. */
  categories: { name: string; description: string; exists: boolean }[]
  attributes: { name: string; dataType: string; allowableValues: string | null; exists: boolean }[]
}

export interface TemplatePreview {
  available: boolean
  alreadyApplied: boolean
  template: Template | null
}

type AnswersPayload = Omit<OnboardingAnswers, 'modulesEdited' | 'legalStructure' | 'gstin'> & {
  legalStructure: string | null
  gstin: string | null
}

export interface OnboardingState {
  setupCompleted: boolean
  completedAt: string | null
  /** Only an owner of the organization may save the setup. */
  canEdit: boolean
  scale: string | null
  /** The business template that was applied, if any. */
  template: TemplateRef | null
  answers: AnswersPayload | null
}

export const fromServer = (a: AnswersPayload | null): OnboardingAnswers =>
  a ? { ...a, legalStructure: a.legalStructure ?? '', gstin: a.gstin ?? '', modulesEdited: true } : emptyAnswers

const toPayload = ({ modulesEdited: _clientOnly, legalStructure, gstin, ...rest }: OnboardingAnswers): AnswersPayload => ({
  ...rest,
  legalStructure: legalStructure || null,
  gstin: gstin || null,
})

const URL = '/api/organization/onboarding'
const stateKey = (workspaceId: string | null) => ['onboarding', 'state', workspaceId] as const

export const useOnboardingOptions = () =>
  useQuery({
    queryKey: ['onboarding', 'options'],
    staleTime: 10 * 60_000,
    queryFn: async () => unwrap(await api.get<ApiEnvelope<OnboardingOptions>>(`${URL}/options`)),
  })

export const useOnboardingState = (workspaceId: string | null) =>
  useQuery({
    queryKey: stateKey(workspaceId),
    enabled: !!workspaceId,
    staleTime: 60_000,
    queryFn: async () => unwrap(await api.get<ApiEnvelope<OnboardingState>>(URL)),
  })

export const useTemplatePreview = (industry: string, operations: string[]) =>
  useQuery({
    queryKey: ['onboarding', 'template', industry, [...operations].sort()],
    enabled: !!industry && operations.length > 0,
    staleTime: 30_000,
    queryFn: async () =>
      unwrap(
        await api.get<ApiEnvelope<TemplatePreview>>(`${URL}/template`, {
          params: { industry, operations },
          paramsSerializer: { indexes: null }, // operations=A&operations=B, as ASP.NET expects
        }),
      ),
  })

export function useSaveOnboarding(workspaceId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (answers: OnboardingAnswers) => (await api.put<ApiEnvelope<OnboardingState>>(URL, toPayload(answers))).data,
    onSuccess: ({ data }) => {
      qc.setQueryData(stateKey(workspaceId), data)
      // A template may have added categories, and the preview now reports them as existing.
      void qc.invalidateQueries({ queryKey: ['onboarding', 'template'] })
      void qc.invalidateQueries({ queryKey: ['product'] })
      void qc.invalidateQueries({ queryKey: ['dropdowns'] })
    },
  })
}
