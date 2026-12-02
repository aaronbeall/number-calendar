import { cn } from '@/lib/utils';
import { ArrowRight } from 'lucide-react';
import { AppIcon } from './AppIcon';
import { useInstallApp } from './useInstallApp';

const APP_URL = `${import.meta.env.BASE_URL}app/`;

/**
 * Store-style "Install the app" badge for the homepage. Once the app is installed on this device it
 * turns into an "Installed" badge that opens the app instead.
 */
export function InstallBadge({ className, tone = 'auto' }: { className?: string; tone?: 'auto' | 'onDark' }) {
  const installApp = useInstallApp();
  const onDark = tone === 'onDark';

  if (installApp.isInstalled) {
    return (
      <a
        href={APP_URL}
        className={cn(
          'group inline-flex shrink-0 whitespace-nowrap items-center gap-3 rounded-2xl px-4 py-2.5 text-left ring-1 transition-colors',
          onDark
            ? 'bg-white/10 ring-white/15 hover:bg-white/15 text-white'
            : 'bg-emerald-50 ring-emerald-600/20 hover:bg-emerald-100 text-emerald-950 dark:bg-emerald-500/10 dark:ring-emerald-400/25 dark:hover:bg-emerald-500/15 dark:text-emerald-50',
          className
        )}
      >
        <AppIcon className="h-9 w-9" installed />
        <span className="flex flex-col leading-tight">
          <span className={cn('text-[11px] font-semibold uppercase tracking-wider', onDark ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-400')}>
            Installed on this device
          </span>
          <span className="font-brand text-base font-bold">Open the app</span>
        </span>
        <ArrowRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-0.5" />
      </a>
    );
  }

  return (
    <>
      <button
        onClick={installApp.install}
        className={cn(
          'group inline-flex shrink-0 whitespace-nowrap items-center gap-3 rounded-2xl px-4 py-2.5 text-left shadow-lg ring-1 transition-all hover:-translate-y-0.5 cursor-pointer',
          onDark
            ? 'bg-white text-brand-navy ring-white/20 shadow-black/20 hover:bg-slate-50'
            : 'bg-brand-navy text-white ring-black/5 shadow-slate-900/15 hover:bg-slate-800 dark:bg-white dark:text-brand-navy dark:hover:bg-slate-100 dark:shadow-black/30',
          className
        )}
      >
        <AppIcon className="h-9 w-9 ring-white/20" />
        <span className="flex flex-col leading-tight">
          <span className={cn('text-[11px] font-semibold uppercase tracking-wider', onDark ? 'text-slate-500' : 'text-slate-300 dark:text-slate-500')}>
            Free · Works offline
          </span>
          <span className="font-brand text-base font-bold">Install the app</span>
        </span>
      </button>
      {installApp.dialog}
    </>
  );
}
