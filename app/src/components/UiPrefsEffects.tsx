import { useEffect } from 'react';
import { usePreference } from '@/hooks/usePreference';
import { UI_PREFS } from '@/lib/ui-state';

/** Applies app-wide preferences to the document. Mounted once at the root. */
export function UiPrefsEffects() {
  const [reduceMotion] = usePreference(UI_PREFS.reduceMotion.key, UI_PREFS.reduceMotion.default);

  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [reduceMotion]);

  return null;
}
