import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isDemoMode, installDemoApi } from './demo/mockApi'

// Demo mode (route /demo or ?demo=true): patch fetch to serve /api/ticketing from
// mock data. Installed before render so no component ever hits the real backend.
if (isDemoMode()) {
  installDemoApi()
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
