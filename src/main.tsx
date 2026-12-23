import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { AccessGate } from './components/AccessGate.tsx'
import './index.css'
import { ThemeProvider } from './theme/ThemeProvider.tsx'
import { ToastProvider } from './toast/ToastProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AccessGate>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AccessGate>
    </ThemeProvider>
  </StrictMode>,
)