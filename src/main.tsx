import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './auth/AuthProvider.tsx'
import { LocaleProvider } from './i18n/locale.tsx'

const router = createBrowserRouter([
  {
    path: '*',
    Component: App,
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
      <Analytics />
    </LocaleProvider>
  </StrictMode>,
)
