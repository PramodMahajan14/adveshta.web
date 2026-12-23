import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { router } from '@/app/router'
import 'pam-grid/styles.css'
import './styles/index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Auth failures are handled by the API client (refresh + retry); don't retry 4xx at all.
      retry: (count, err) => {
        const status = (err as { response?: { status?: number } })?.response?.status
        return !(status && status >= 400 && status < 500) && count < 2
      },
    },
  },
})

createRoot(document.getElementById('root')!).render(
  // <StrictMode>
  <QueryClientProvider client={queryClient}>
    <RouterProvider router={router} />
  </QueryClientProvider>
  // </StrictMode>,
)
