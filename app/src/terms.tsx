/**
 * Entry point for terms.html, served at /terms. Like the homepage, the legal pages load no app code and
 * aren't precached by the PWA.
 */
import { renderLegalPage } from './features/legal/renderLegalPage'

renderLegalPage('terms')
