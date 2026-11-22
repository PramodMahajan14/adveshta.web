import axios from 'axios'

export interface ApiError {
  status: number | null
  message: string
  /** Flattened detail messages (validation / identity errors) and machine codes such as `workspace_required`. */
  details: string[]
}

/** Normalises any thrown value into something safe to show. */
export function toApiError(err: unknown): ApiError {
  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return { status: null, message: 'Cannot reach the server. Check your connection and try again.', details: [] }
    }
    const body = err.response.data as { message?: string; errors?: unknown } | undefined
    return {
      status: err.response.status,
      message: body?.message || 'Something went wrong. Please try again.',
      details: flatten(body?.errors),
    }
  }
  return { status: null, message: err instanceof Error ? err.message : 'Something went wrong.', details: [] }
}

function flatten(errors: unknown): string[] {
  if (!errors) return []
  if (Array.isArray(errors)) return errors.filter((e): e is string => typeof e === 'string')
  if (typeof errors === 'object') return Object.values(errors).flatMap(flatten)
  return typeof errors === 'string' ? [errors] : []
}

export const getErrorMessage = (err: unknown) => toApiError(err).message
