/**
 * When to show the install banner: from the second visit (a new browser session counts as a visit),
 * and not again for a while after someone says "Not now".
 */
import { dismissHint, getHintDismissedAt } from '@/lib/ui-state';

const VISITS_KEY = 'ngu:visits';
const SESSION_KEY = 'ngu:visit-counted';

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
  const at = getHintDismissedAt('installBanner');
  return at != null && now - at < SNOOZE_DAYS * 24 * 60 * 60 * 1000;
}

/** "Not now" on the banner. Preferences > Reset hints clears it. */
export function snoozeBanner() {
  dismissHint('installBanner');
}
