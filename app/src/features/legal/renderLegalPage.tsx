import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/global.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { LegalPage } from './LegalPage'
import { PrivacyPolicy } from './PrivacyPolicy'
import { TermsOfService } from './TermsOfService'

/** Renders a legal page into #root. Called by the src/terms.tsx and src/privacy.tsx entries. */
export function renderLegalPage(doc: 'terms' | 'privacy') {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ThemeProvider>
        {doc === 'privacy' ? (
          <LegalPage doc="privacy" title="Privacy Policy"><PrivacyPolicy /></LegalPage>
        ) : (
          <LegalPage doc="terms" title="Terms of Service"><TermsOfService /></LegalPage>
        )}
      </ThemeProvider>
    </StrictMode>,
  )
}
