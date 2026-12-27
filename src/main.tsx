import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { i18nReady } from '@/app/i18n'
import { setupPwa } from '@/infrastructure/pwa'
import '@/styles/globals.css'

const container = document.getElementById('root')
if (!container) {
  throw new Error('Root element #root was not found')
}

const root = createRoot(container)

function render() {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// Si el idioma no se puede cargar, la app arranca igualmente en español.
i18nReady.then(render, render)

if (import.meta.env.PROD) setupPwa()
