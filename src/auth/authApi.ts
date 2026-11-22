import { api, unwrap } from '@/lib/api/client'
import { session } from '@/lib/api/session'
import type { AuthTokens, LoginPayload, Me, RegisterPayload, Workspace, ApiEnvelope } from './types'

export const authApi = {
  login: async ({ email, password }: LoginPayload) =>
    unwrap(await api.post<ApiEnvelope<AuthTokens>>('/api/auth/login', { email, password })),

  register: async (payload: RegisterPayload) =>
    unwrap(await api.post<ApiEnvelope<{ userId: string; employeeId: string; organizationId: string }>>('/api/auth/register', payload)),

  workspaces: async () => unwrap(await api.get<ApiEnvelope<Workspace[]>>('/api/auth/workspaces')),

  /** Passing the current refresh token lets the server retire it, so old sessions don't pile up. */
  selectWorkspace: async (workspaceId: string) =>
    unwrap(
      await api.post<ApiEnvelope<AuthTokens>>('/api/auth/select-workspace', {
        workspaceId,
        refreshToken: session.getRefreshToken(),
      }),
    ),

  me: async () => unwrap(await api.get<ApiEnvelope<Me>>('/api/auth/me')),

  logout: () => api.post('/api/auth/logout', { refreshToken: session.getRefreshToken() }),

  logoutAll: () => api.post('/api/auth/logout-all'),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/api/auth/change-password', { currentPassword, newPassword }),
}
