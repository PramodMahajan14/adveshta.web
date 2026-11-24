import { useQuery } from '@tanstack/react-query'
import { api, unwrap } from '@/lib/api/client'
import { getErrorMessage } from '@/lib/api/errors'
import type { ApiEnvelope } from '@/auth/types'
import { Alert, Spinner } from '@/components/auth-ui'

interface EmployeeRow {
  id: string
  firstName: string
  lastName: string
  email: string
  isActive: boolean
}

/** Reference for a workspace-scoped, permission-protected API call (route is gated by <RequireAccess>). */
export function EmployeesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => unwrap(await api.get<ApiEnvelope<EmployeeRow[]>>('/api/employees')),
  })

  return (
    <div>
      <h1 className="m-0 mb-5 text-[22px] font-bold tracking-tight">Employees</h1>
      {isLoading && <Spinner />}
      {error && <Alert>{getErrorMessage(error)}</Alert>}
      {data && (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full border-collapse text-left text-[13.5px]">
            <thead className="bg-sunken text-[12px] uppercase tracking-wide text-fg-muted">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id} className="border-t border-line">
                  <td className="px-4 py-2.5 font-medium">{e.firstName} {e.lastName}</td>
                  <td className="px-4 py-2.5 text-fg-muted">{e.email}</td>
                  <td className="px-4 py-2.5">{e.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
