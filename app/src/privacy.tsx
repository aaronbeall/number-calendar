/**
 * Entry point for privacy.html, served at /privacy. Like the homepage, the legal pages load no app code and
 * aren't precached by the PWA.
 */
import { renderLegalPage } from './features/legal/renderLegalPage'

renderLegalPage('privacy')
