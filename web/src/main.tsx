import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { AuthProvider } from './lib/auth'
import { SavedProvider } from './lib/saved'
import './assets/styles/index.css'

// After a new release an open tab may ask for a page file that is gone: reload once to get the new one.
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('st9_reloaded') ?? 0)
  if (Date.now() - last < 60_000) return
  sessionStorage.setItem('st9_reloaded', String(Date.now()))
  location.reload()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <SavedProvider>
        <App />
      </SavedProvider>
    </AuthProvider>
  </React.StrictMode>,
)
