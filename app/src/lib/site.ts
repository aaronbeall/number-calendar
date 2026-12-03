/** The public site. Shares always point here: app URLs show data that only exists in the sharer's browser. */
export const SITE_URL = 'https://numbersgoup.app';
export const SHARE_URL = `${SITE_URL}/`;

export const SUPPORT_EMAIL = 'support@numbersgoup.app';
export const supportMailto = (subject?: string) =>
  `mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;

export const TERMS_URL = '/terms';
export const PRIVACY_URL = '/privacy';

/**
 * The homepage, bypassing the returning-visitor redirect. A plain "/" sends anyone with saved data
 * straight to the app (see the inline script at the top of index.html).
 */
export const WEBSITE_URL = `${import.meta.env.BASE_URL}?home`;

/**
 * How many calendars this browser has, mirrored into localStorage by the app so the homepage can
 * read it synchronously before first paint. Must match the key in index.html's inline script.
 */
const CALENDAR_COUNT_KEY = 'ngu.calendarCount';

export function getStoredCalendarCount(): number {
  try {
    return Number(localStorage.getItem(CALENDAR_COUNT_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function setStoredCalendarCount(count: number) {
  try {
    if (count > 0) localStorage.setItem(CALENDAR_COUNT_KEY, String(count));
    else localStorage.removeItem(CALENDAR_COUNT_KEY);
  } catch {
    // storage blocked: the homepage just won't redirect
  }
}

/**
 * EmailOctopus inline form that "Sign up for updates" posts to. It's the form's embed script URL
 * without ".js" (Grow > Forms > your inline form > embed code). Posting to the form keeps the API key
 * off the client. The form's hidden reCAPTCHA must be turned off in its Settings, or posts are refused.
 * Empty means not set up yet: the signup dialog says so instead of pretending to subscribe.
 */
export const UPDATES_SIGNUP_FORM_URL = '';
