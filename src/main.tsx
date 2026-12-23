import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { AccessGate } from './components/AccessGate.tsx'
import './index.css'
import { ToastProvider } from './toast/ToastProvider.tsx'

document.documentElement.classList.remove('dark')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AccessGate>
      <ToastProvider>
        <App />
      </ToastProvider>
    </AccessGate>
  </StrictMode>,
)