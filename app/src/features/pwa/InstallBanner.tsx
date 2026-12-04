import { Lock, WifiOff, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AppIcon } from './AppIcon';
import { installedPlaceName } from './install';
import { isBannerSnoozed, MIN_VISITS, recordVisit, snoozeBanner } from './nudge';
import { useInstallApp } from './useInstallApp';
import { usePreference } from '@/hooks/usePreference';
import { UI_PREFS } from '@/lib/ui-state';

/** Wait a moment after the app opens, so the banner doesn't compete with the first look at the data. */
const SHOW_DELAY_MS = 4000;

/**
 * A one-time install card at the bottom of the app. It shows from the second visit, only where one
 * tap installs (or shows short iPhone steps), never inside the installed app, and stays away for a
 * few weeks after "Not now". Opening the app with `?install` (the homepage's install badge) shows it
 * right away.
 */
export function InstallBanner() {
  const installApp = useInstallApp();
  const [requested] = useState(() => new URLSearchParams(window.location.search).has('install'));
  const [eligible] = useState(() => {
    const visits = recordVisit();
    return requested || (visits >= MIN_VISITS && !isBannerSnoozed());
  });
  // Turning off "Tips and suggestions" in Preferences hides the unasked-for banner (?install still shows it)
  const [showTips] = usePreference(UI_PREFS.showTips.key, UI_PREFS.showTips.default);
  const [visible, setVisible] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    if (!eligible || !installApp.canInstall || closed || (!showTips && !requested)) return;
    const timer = setTimeout(() => setVisible(true), requested ? 300 : SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [eligible, installApp.canInstall, closed, requested, showTips]);

  useEffect(() => {
    if (!requested) return;
    // Drop ?install so a reload or a shared link doesn't open the banner again.
    const url = new URL(window.location.href);
    url.searchParams.delete('install');
    window.history.replaceState(window.history.state, '', url);
  }, [requested]);

  const close = (snooze: boolean) => {
    if (snooze) snoozeBanner();
    setClosed(true);
    setVisible(false);
  };

  return (
    <>
      {visible && installApp.canInstall && (showTips || requested) && (
        <div
          role="dialog"
          aria-labelledby="install-banner-title"
          className="fixed inset-x-3 bottom-3 z-50 sm:left-4 sm:right-auto sm:bottom-4 sm:w-[380px] overflow-hidden rounded-2xl bg-brand-navy text-white shadow-2xl shadow-slate-900/30 ring-1 ring-white/10 animate-in fade-in slide-in-from-bottom-6 duration-500"
        >
          <div className="pointer-events-none absolute -top-16 -left-16 h-40 w-40 rounded-full bg-emerald-500/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -right-16 h-40 w-40 rounded-full bg-red-500/20 blur-3xl" />
          <button
            onClick={() => close(true)}
            className="absolute right-2 top-2 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="relative flex gap-3 p-4 pr-10">
            <AppIcon className="h-12 w-12 ring-white/15" />
            <div className="min-w-0">
              <p id="install-banner-title" className="font-brand text-base font-bold leading-tight">Install Numbers Go Up</p>
              <p className="mt-1 text-sm leading-snug text-slate-300">
                Keep your calendars one tap away on your {installedPlaceName(installApp.platform)}, in a window of their own.
              </p>
            </div>
          </div>
          <ul className="relative flex flex-wrap gap-1.5 px-4 text-xs text-slate-200">
            {[
              { Icon: WifiOff, label: 'Works offline' },
              { Icon: Zap, label: 'Opens instantly' },
              { Icon: Lock, label: 'Data stays on device' },
            ].map(({ Icon, label }) => (
              <li key={label} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1">
                <Icon className="h-3 w-3 text-emerald-400" />
                {label}
              </li>
            ))}
          </ul>
          <div className="relative mt-4 flex items-center justify-end gap-2 border-t border-white/10 bg-black/10 px-4 py-3">
            <button onClick={() => close(true)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer">
              Not now
            </button>
            <button
              onClick={async () => {
                await installApp.install();
                close(false);
              }}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-emerald-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 cursor-pointer"
            >
              {installApp.method === 'ios' ? 'Show me how' : 'Install'}
            </button>
          </div>
        </div>
      )}
      {installApp.dialog}
    </>
  );
}
