import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { LocaleProvider } from './i18n/locale.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <Analytics />
    </LocaleProvider>
  </StrictMode>,
)
