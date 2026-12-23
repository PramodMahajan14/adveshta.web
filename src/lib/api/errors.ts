import axios from 'axios'

export interface ApiError {
  success: boolean
  message: string
  data: null
  errors: Record<string, string[]>
  details: string[]
  statusCode: number | null
  timestamp: string
}

/** Normalises any thrown value into something safe to show. */
export function toApiError(err: unknown): ApiError {
  const now = new Date().toISOString()

  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return {
        success: false,
        statusCode: null,
        message: 'Cannot reach the server. Check your connection and try again.',
        data: null,
        errors: {},
        details: [],
        timestamp: now,
      }
    }

    const body = err.response.data as
      | {
        message?: string
        title?: string
        errors?: Record<string, string[]> | unknown
        timestamp?: string
      }
      | undefined

    const rawErrors = isFieldErrorMap(body?.errors) ? body.errors : {}
    const details = flatten(body?.errors)

    return {
      success: false,
      statusCode: err.response.status,
      message:
        body?.message ||
        body?.title ||
        details[0] ||
        'Something went wrong. Please try again.',
      data: null,
      errors: rawErrors,
      details,
      timestamp: body?.timestamp ?? now,
    }
  }

  return {
    success: false,
    statusCode: null,
    message: err instanceof Error ? err.message : 'Something went wrong.',
    data: null,
    errors: {},
    details: [],
    timestamp: now,
  }
}

function isFieldErrorMap(errors: unknown): errors is Record<string, string[]> {
  return typeof errors === 'object' && errors !== null && !Array.isArray(errors)
}

function flatten(errors: unknown): string[] {
  if (!errors) return []
  if (Array.isArray(errors)) return errors.filter((e): e is string => typeof e === 'string')
  if (typeof errors === 'object') return Object.values(errors).flatMap(flatten)
  return typeof errors === 'string' ? [errors] : []
}

export const getErrorMessage = (err: unknown): string => {
  const parsed = toApiError(err)
  return parsed.details[0] ?? parsed.message
}