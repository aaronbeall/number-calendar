import { useSyncExternalStore } from 'react';

/** Chrome/Edge/Samsung fire this when the app meets the install criteria. Not in lib.dom yet. */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

/** Remembers that the app was installed from this browser, so a browser tab can say so. */
const INSTALLED_KEY = 'ngu:pwa-installed';

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let standalone = false;
let installedHere = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());

function readFlag() {
  try { return localStorage.getItem(INSTALLED_KEY) === '1'; } catch { return false; }
}
function writeFlag(value: boolean) {
  try {
    if (value) localStorage.setItem(INSTALLED_KEY, '1');
    else localStorage.removeItem(INSTALLED_KEY);
  } catch {
    // storage blocked: the installed badge just won't show in the browser
  }
}

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    // iOS Safari home screen apps
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/** iPhone/iPad Safari has no install prompt API; users add to the home screen from the Share sheet. */
export function isIOS() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  // iPadOS 13+ reports itself as Mac, but has touch
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

export type Platform = 'ios' | 'android' | 'mac' | 'windows' | 'chromeos' | 'linux' | 'other';

export function getPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'other';
  if (isIOS()) return 'ios';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/cros/i.test(ua)) return 'chromeos';
  if (/macintosh|mac os x/i.test(ua)) return 'mac';
  if (/windows/i.test(ua)) return 'windows';
  if (/linux/i.test(ua)) return 'linux';
  return 'other';
}

/** Where an installed app shows up, for copy like "Open it from your home screen". */
export function installedPlaceName(platform = getPlatform()) {
  switch (platform) {
    case 'ios':
    case 'android':
      return 'home screen';
    case 'mac':
      return 'Dock or Launchpad';
    case 'windows':
      return 'Start menu';
    default:
      return 'app list';
  }
}

/**
 * Starts listening for install events. Called once from each entry (main.tsx, home.tsx) before React
 * renders, because `beforeinstallprompt` can fire before any component has mounted.
 */
export function initInstallPrompt() {
  if (typeof window === 'undefined') return;
  standalone = isStandalone();
  installedHere = standalone || readFlag();
  if (standalone) writeFlag(true);

  window.addEventListener('beforeinstallprompt', e => {
    // Keep the browser's mini-infobar from showing; we offer install from our own UI instead.
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    // Chrome only offers this when the app isn't installed, so it was uninstalled since.
    installedHere = false;
    writeFlag(false);
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedHere = true;
    writeFlag(true);
    emit();
  });
  // Chrome can also say directly whether this web app is installed (see related_applications in
  // site.webmanifest). It's a hint on top of the flag, which covers the other browsers.
  const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
  nav.getInstalledRelatedApps?.().then(apps => {
    if (apps.length > 0 && !installedHere) {
      installedHere = true;
      writeFlag(true);
      emit();
    }
  }).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * - `standalone`: running as the installed app right now
 * - `installed`: installed on this device, but this is a browser tab
 * - `prompt`: the browser's install dialog is available (Chrome, Edge, Android)
 * - `ios`: show Add to Home Screen instructions
 * - `unavailable`: browser doesn't support installing, or criteria not met yet
 */
export type InstallState = 'standalone' | 'installed' | 'prompt' | 'ios' | 'unavailable';

function getState(): InstallState {
  if (standalone) return 'standalone';
  if (deferredPrompt) return 'prompt';
  if (installedHere) return 'installed';
  if (isIOS()) return 'ios';
  return 'unavailable';
}

/** Shows the browser's install dialog. Resolves to true if the user accepted. */
export async function promptInstall() {
  const prompt = deferredPrompt;
  if (!prompt) return false;
  await prompt.prompt();
  const { outcome } = await prompt.userChoice;
  // A prompt can only be used once.
  deferredPrompt = null;
  emit();
  return outcome === 'accepted';
}

export function useInstallState() {
  return useSyncExternalStore(subscribe, getState, () => 'unavailable' as InstallState);
}

export type Browser = 'safari' | 'chromium' | 'firefox' | 'samsung' | 'other';

export function getBrowser(): Browser {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/firefox|fxios/i.test(ua)) return 'firefox';
  if (/samsungbrowser/i.test(ua)) return 'samsung';
  if (/crios|chrome|chromium|edg/i.test(ua)) return isIOS() ? 'safari' : 'chromium'; // iOS browsers all install through Safari's Share sheet
  if (/safari/i.test(ua)) return 'safari';
  return 'other';
}

/**
 * How installing works here:
 * - `prompt`: the browser's own install dialog, ready to show
 * - `ios`: Share sheet, Add to Home Screen
 * - `manual`: the browser can install, but only from its own menu (Safari on Mac, Android browsers
 *   without the prompt, Chrome before it decides to offer the prompt)
 * - `none`: this browser can't install web apps (Firefox on desktop)
 */
export type InstallMethod = 'prompt' | 'ios' | 'manual' | 'none';

export function getInstallMethod(state: InstallState): InstallMethod {
  if (state === 'prompt') return 'prompt';
  if (isIOS()) return 'ios';
  const browser = getBrowser();
  const platform = getPlatform();
  if (platform === 'android') return 'manual';
  if (browser === 'firefox' || browser === 'other') return 'none';
  if (browser === 'safari' && platform !== 'mac') return 'none';
  return 'manual';
}
