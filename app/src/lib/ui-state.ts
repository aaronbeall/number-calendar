/**
 * Small UI state the app keeps in localStorage, in one place.
 *
 * There are two kinds:
 * - Preferences: settings someone picks on purpose (reduce motion, tips). Shown as controls in Preferences.
 * - Hints: things the app remembers so it doesn't nag (a dismissed banner, a "don't show again", a
 *   one-time tip already seen). Preferences can reset them all so every hint shows again.
 *
 * To add one, register it below and read it with `usePreference(UI_PREFS.x.key, UI_PREFS.x.default)`
 * or `useHint('x')`. Anything registered here is covered by the matching reset.
 *
 * The theme lives in ThemeProvider under its own "theme" key, which predates this file.
 */

export const UI_PREFS = {
  reduceMotion: { key: 'reduceMotion', default: false as boolean },
  showTips: { key: 'showTips', default: true as boolean },
} satisfies Record<string, { key: string; default: unknown }>;

export type UiPrefId = keyof typeof UI_PREFS;

export const UI_HINTS = {
  installBanner: {
    key: 'ngu:install-banner-dismissed-at',
    label: 'Install app banner',
  },
  updatesSignup: {
    key: 'ngu:updates-signed-up',
    label: 'Sign up for updates',
  },
} as const satisfies Record<string, { key: string; label: string }>;

export type UiHintId = keyof typeof UI_HINTS;

/** Fired on window after this module changes storage, so hooks in the same tab re-read it. */
export const UI_STATE_EVENT = 'ngu:ui-state';

function notify(keys: string[]) {
  try {
    window.dispatchEvent(new CustomEvent(UI_STATE_EVENT, { detail: { keys } }));
  } catch {
    // no window (tests, SSR)
  }
}

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function remove(keys: string[]) {
  try { keys.forEach(key => localStorage.removeItem(key)); } catch { /* storage blocked */ }
  notify(keys);
}

/** When the hint was dismissed (ms since epoch), or null if it hasn't been. */
export function getHintDismissedAt(id: UiHintId): number | null {
  const at = Number(read(UI_HINTS[id].key));
  return at > 0 ? at : null;
}

export function isHintDismissed(id: UiHintId): boolean {
  return getHintDismissedAt(id) != null;
}

export function dismissHint(id: UiHintId, at = Date.now()) {
  const { key } = UI_HINTS[id];
  try { localStorage.setItem(key, String(at)); } catch { /* storage blocked */ }
  notify([key]);
}

export function restoreHint(id: UiHintId) {
  remove([UI_HINTS[id].key]);
}

/** Hints currently dismissed, for showing what a reset would bring back. */
export function getDismissedHints(): UiHintId[] {
  return (Object.keys(UI_HINTS) as UiHintId[]).filter(isHintDismissed);
}

/** Shows every hint, banner and one-time tip again. */
export function resetHints() {
  remove(Object.values(UI_HINTS).map(hint => hint.key));
}

/** Puts every registered preference back to its default. */
export function resetPreferences() {
  remove(Object.values(UI_PREFS).map(pref => pref.key));
}
