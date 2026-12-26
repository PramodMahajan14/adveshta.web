import { Navigate, Outlet, createBrowserRouter, Link } from 'react-router-dom'
import { Toaster } from 'sonner'
import { useThemeEffect } from '@/store/useUiStore'
import { AuthProvider } from '@/auth/AuthProvider'
import { Guard } from '@/auth/Guard'
import { AuthStage } from '@/auth/types'
import { AuthLayout } from '@/features/auth/AuthLayout'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { SelectWorkspacePage } from '@/features/auth/SelectWorkspacePage'
import { AppLayout } from '@/components/layout/AppLayout'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { EmployeesPage } from '@/features/dashboard/EmployeesPage'
import { ItemAttributesPage, ItemCategoriesPage, ItemMastersPage, ItemTypesPage, ItemVariantsPage, ManufacturersPage, UnitsPage } from '@/features/products/pages'
import { ItemMasterDetailsPage } from '@/features/products/ItemMasterDetailsPage'
import { VariantFormPage } from '@/features/products/VariantFormPage'
import { SettingsLayout } from '@/features/settings/SettingsLayout'
import { SETTINGS_SECTIONS } from '@/features/settings/sections'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { OnboardingGate } from '@/features/onboarding/OnboardingGate'

function Root() {
  useThemeEffect()
  return (
    <AuthProvider>
      <Outlet />
      <Toaster position="top-right" richColors closeButton />
    </AuthProvider>
  )
}

function NotFound() {
  return (
    <div className="grid min-h-[var(--app-vh)] place-items-center text-center">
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
          { path: '/onboarding', element: <OnboardingPage /> },
          {
            element: <OnboardingGate />,
            children: [
              {
                element: <AppLayout />,
                children: [
                  { path: '/dashboard', element: <DashboardPage /> },
                  { path: '/employees', element: <EmployeesPage /> },
                  { path: '/products', element: <Navigate to="/products/items" replace /> },
                  // Old addresses of the masters that moved under Settings.
                  ...SETTINGS_SECTIONS.map(({ path }) => ({ path: `/products/${path}`, element: <Navigate to={`/settings/${path}`} replace /> })),
                  {
                    path: '/settings',
                    element: <SettingsLayout />,
                    children: [
                      { index: true, element: <Navigate to="/settings/categories" replace /> },
                      { path: 'categories', element: <ItemCategoriesPage /> },
                      { path: 'item-types', element: <ItemTypesPage /> },
                      { path: 'variants', element: <ItemVariantsPage /> },
                      { path: 'units', element: <UnitsPage /> },
                      { path: 'attributes', element: <ItemAttributesPage /> },
                      { path: 'manufacturers', element: <ManufacturersPage /> },
                    ],
                  },
                  { path: '/products/items', element: <ItemMastersPage /> },
                  { path: '/products/items/:id', element: <ItemMasterDetailsPage /> },
                  { path: '/products/variants/new', element: <VariantFormPage /> },
                  { path: '/products/variants/:id/edit', element: <VariantFormPage /> },
                ],
              },
            ],
          },
        ],
      },

      { path: '*', element: <NotFound /> },
    ],
  },
])
