// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { isBannerSnoozed, recordVisit, snoozeBanner, SNOOZE_DAYS } from '../nudge';

describe('install banner nudge', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('counts a visit once per browser session', () => {
    expect(recordVisit()).toBe(1);
    expect(recordVisit()).toBe(1);
    sessionStorage.clear(); // a new session
    expect(recordVisit()).toBe(2);
  });

  it('stays snoozed for a few weeks after "Not now"', () => {
    expect(isBannerSnoozed()).toBe(false);
    snoozeBanner();
    expect(isBannerSnoozed()).toBe(true);
    const later = Date.now() + (SNOOZE_DAYS + 1) * 24 * 60 * 60 * 1000;
    expect(isBannerSnoozed(later)).toBe(false);
  });
});
