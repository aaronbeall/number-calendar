// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dismissHint, getDismissedHints, isHintDismissed, resetHints, resetPreferences, UI_PREFS, UI_STATE_EVENT } from '../ui-state';

describe('ui-state', () => {
  beforeEach(() => localStorage.clear());

  it('dismisses and resets hints', () => {
    expect(getDismissedHints()).toEqual([]);
    dismissHint('installBanner');
    dismissHint('updatesSignup');
    expect(isHintDismissed('installBanner')).toBe(true);
    expect(getDismissedHints()).toHaveLength(2);
    resetHints();
    expect(getDismissedHints()).toEqual([]);
  });

  it('resets preferences without touching other data', () => {
    localStorage.setItem(UI_PREFS.reduceMotion.key, 'true');
    localStorage.setItem('ngu.calendarCount', '3');
    resetPreferences();
    expect(localStorage.getItem(UI_PREFS.reduceMotion.key)).toBeNull();
    expect(localStorage.getItem('ngu.calendarCount')).toBe('3');
  });

  it('tells same-tab listeners which keys changed', () => {
    const listener = vi.fn();
    window.addEventListener(UI_STATE_EVENT, listener);
    resetPreferences();
    window.removeEventListener(UI_STATE_EVENT, listener);
    expect((listener.mock.calls[0][0] as CustomEvent).detail.keys).toContain(UI_PREFS.showTips.key);
  });
});
