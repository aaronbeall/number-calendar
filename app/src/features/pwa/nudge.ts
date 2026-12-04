/**
 * When to show the install banner: from the second visit (a new browser session counts as a visit),
 * and not again for a while after someone says "Not now".
 */
const VISITS_KEY = 'ngu:visits';
const SESSION_KEY = 'ngu:visit-counted';
const DISMISSED_KEY = 'ngu:install-banner-dismissed-at';

export const MIN_VISITS = 2;
export const SNOOZE_DAYS = 21;

function safe<T>(fn: () => T, fallback: T): T {
  try { return fn(); } catch { return fallback; }
}

/** Counts this visit once per browser session and returns the total. */
export function recordVisit(): number {
  return safe(() => {
    const visits = Number(localStorage.getItem(VISITS_KEY) || 0);
    if (sessionStorage.getItem(SESSION_KEY)) return visits;
    sessionStorage.setItem(SESSION_KEY, '1');
    localStorage.setItem(VISITS_KEY, String(visits + 1));
    return visits + 1;
  }, 0);
}

export function isBannerSnoozed(now = Date.now()) {
  return safe(() => {
    const at = Number(localStorage.getItem(DISMISSED_KEY) || 0);
    return at > 0 && now - at < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
  }, false);
}

export function snoozeBanner() {
  safe(() => localStorage.setItem(DISMISSED_KEY, String(Date.now())), undefined);
}

const SHOWN_KEY = 'ngu:install-banner-shown';

/** Other gentle prompts (like the backup reminder) wait for another session once the install banner has shown. */
export function markInstallBannerShown() {
  safe(() => sessionStorage.setItem(SHOWN_KEY, '1'), undefined);
}

export function installBannerShownThisSession() {
  return safe(() => sessionStorage.getItem(SHOWN_KEY) === '1', false);
}
