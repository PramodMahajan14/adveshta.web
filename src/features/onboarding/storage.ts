import { emptyAnswers, type OnboardingAnswers } from './schema'

/* Unsaved work only, one record per workspace in this browser. Completed setup lives on the server. */

export interface Draft {
  /** "Set up later" was chosen, so don't send the user back to onboarding. */
  skipped: boolean
  step: number
  /** Null when nothing has been typed yet. */
  answers: OnboardingAnswers | null
}

const key = (workspaceId: string) => `adveshta.onboarding.${workspaceId}`

export function loadDraft(workspaceId: string): Draft {
  const none: Draft = { skipped: false, step: 0, answers: null }
  try {
    const saved = JSON.parse(localStorage.getItem(key(workspaceId)) ?? 'null') as (Partial<Draft> & { status?: string }) | null
    if (!saved) return none
    return {
      skipped: saved.skipped ?? saved.status === 'skipped',
      step: saved.step ?? 0,
      answers: saved.answers ? { ...emptyAnswers, ...saved.answers } : null,
    }
  } catch {
    return none
  }
}

export const saveDraft = (workspaceId: string, draft: Draft) => localStorage.setItem(key(workspaceId), JSON.stringify(draft))

export const clearDraft = (workspaceId: string) => localStorage.removeItem(key(workspaceId))
