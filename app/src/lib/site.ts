/**
 * The app's public identity: its domain, support address and legal pages. Use these instead of
 * writing URLs or email addresses inline, so a change of domain or address is one edit.
 */
export const SITE_URL = 'https://numbersgoup.app';
export const SITE_NAME = 'Numbers Go Up';
export const SITE_DOMAIN = 'numbersgoup.app';

/** Where people write for help, privacy requests and legal notices. */
export const SUPPORT_EMAIL = 'support@numbersgoup.app';
export const supportMailto = (subject?: string) =>
  `mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;

/** Paths under the site's base URL (GitHub Pages serves terms.html at /terms). */
export const TERMS_URL = `${import.meta.env.BASE_URL}terms`;
export const PRIVACY_URL = `${import.meta.env.BASE_URL}privacy`;
