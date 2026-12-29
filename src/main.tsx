import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Self-hosted fonts — no external requests (offline-safe, no network failures).
import '@fontsource/cairo/400.css'
import '@fontsource/cairo/700.css'
import '@fontsource/tajawal/400.css'
import '@fontsource/tajawal/700.css'
import './styles/index.css'

import App from './App'
import { I18nProvider } from './i18n'

const container = document.getElementById('root')
if (!container) {
  throw new Error('Root container #root was not found in index.html')
}

createRoot(container).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
)
