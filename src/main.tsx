import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { refreshPalette } from '@/fx/palette'
import App from './App'

// the canvas FX read their colours from the active theme (data-theme="ojou" is set on <html>)
refreshPalette()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// browser cache for repeat visits (public/sw.js); production builds only, so dev never serves stale files
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
