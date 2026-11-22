/* API contract — mirrors Adveshta.Api (Dtos/Auth/AuthDtos.cs + Common/ApiResponse.cs). */

/** Auth stage state machine. The store is the source of truth; never infer the stage from a decoded JWT. */
export const AuthStage = {
  UNAUTHENTICATED: 'unauthenticated',
  /** Logged in, but no workspace chosen yet: can only list/select workspaces. */
  AUTHENTICATED: 'authenticated',
  /** Workspace-scoped token: full app access, subject to permissions. */
  TENANT_SCOPED: 'tenant_scoped',
} as const
export type AuthStageType = (typeof AuthStage)[keyof typeof AuthStage]

const ORDER: AuthStageType[] = [AuthStage.UNAUTHENTICATED, AuthStage.AUTHENTICATED, AuthStage.TENANT_SCOPED]
export const stageAtLeast = (current: AuthStageType, required: AuthStageType) =>
  ORDER.indexOf(current) >= ORDER.indexOf(required)

export interface ApiEnvelope<T> {
  success: boolean
  message: string
  data: T
  errors?: unknown
  statusCode: number
  timestamp: string
}

export interface AuthTokens {
  accessToken: string
  accessTokenExpiresAt: string
  refreshToken: string
  refreshTokenExpiresAt: string
  /** Workspace the tokens are scoped to; null for a user-level (pre-workspace) session. */
  organizationId: string | null
  tokenType: string
}

export interface LoginPayload {
  email: string
  password: string
  /** Client-only: persist the session across browser restarts (localStorage) vs this tab only (sessionStorage). */
  remember?: boolean
}

export interface RegisterPayload {
  organizationName: string
  firstName: string
  lastName: string
  email: string
  password: string
  contactNumber?: string
}

export interface Workspace {
  id: string
  name: string
}

export interface Me {
  userId: string
  email: string
  firstName: string
  lastName: string
  employeeId: string
  isRoot: boolean
  organizationId: string | null
  organizationName: string | null
  roles: string[]
  permissions: string[]
}

export interface AuthUser {
  id: string
  email: string
  firstName: string
  lastName: string
  name: string
  isRoot: boolean
}
