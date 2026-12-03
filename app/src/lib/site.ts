/** The public site. Shares always point here: app URLs show data that only exists in the sharer's browser. */
export const SITE_URL = 'https://numbersgoup.app';
export const SHARE_URL = `${SITE_URL}/`;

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
