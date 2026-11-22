import { Navigate, Outlet, createBrowserRouter, Link } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/auth/AuthProvider'
import { Guard } from '@/auth/Guard'
import { RequireAccess } from '@/auth/RequireAccess'
import { PERMISSIONS } from '@/auth/permissions'
import { AuthStage } from '@/auth/types'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { SelectWorkspacePage } from '@/features/auth/SelectWorkspacePage'
import { AppLayout } from '@/features/dashboard/AppLayout'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { EmployeesPage } from '@/features/dashboard/EmployeesPage'

function Root() {
  return (
    <AuthProvider>
      <Outlet />
      <Toaster position="top-right" richColors closeButton />
    </AuthProvider>
  )
}

function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center text-center">
      <div>
        <h1 className="m-0 mb-2 text-[22px] font-bold">Page not found</h1>
        <Link to="/dashboard" className="text-[13px] font-semibold text-brand-600 hover:underline">Go to dashboard</Link>
      </div>
    </div>
  )
}

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/', element: <Navigate to="/dashboard" replace /> },

      // Public: bounced to the right place if already signed in
      {
        element: <Guard redirectIfAuthenticated />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: '/auth/login', element: <LoginPage /> },
              { path: '/auth/register', element: <RegisterPage /> },
            ],
          },
        ],
      },

      // Signed in, workspace not yet chosen (also reachable later via "Switch workspace")
      {
        element: <Guard minStage={AuthStage.AUTHENTICATED} />,
        children: [{ element: <AuthLayout />, children: [{ path: '/auth/select-workspace', element: <SelectWorkspacePage /> }] }],
      },

      // Workspace-scoped app
      {
        element: <Guard minStage={AuthStage.TENANT_SCOPED} />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/dashboard', element: <DashboardPage /> },
              {
                element: <RequireAccess permission={PERMISSIONS.employee.view} />,
                children: [{ path: '/employees', element: <EmployeesPage /> }],
              },
            ],
          },
        ],
      },

      { path: '*', element: <NotFound /> },
    ],
  },
])
