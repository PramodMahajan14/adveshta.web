import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { ApiEnvelope } from '@/auth/types'
import { getErrorMessage } from './errors'

/** A save that toasts the server's message. One save changes stock, money and reports, so all queries are refreshed. */
export function useAction<T, R = unknown>(run: (v: T) => Promise<{ data: ApiEnvelope<R> }>, onDone?: (result: R) => void) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: T) => (await run(v)).data,
    onSuccess: (res) => {
      void qc.invalidateQueries()
      toast.success(res.message)
      onDone?.(res.data as R)
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  })
}
