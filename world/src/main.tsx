import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { migrateLegacyBranding } from './lib/storage'
import { installBugCapture } from '../../shared/bug-capture.mjs'

migrateLegacyBranding()
installBugCapture()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (!localStorage.getItem('gv_session_token')) {
  window.location.replace('/#login-gantry')
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/world/sw.js').catch(() => undefined)
  })
}
