import { BrandMark } from '@/components/brand/Brand';
import { cn } from '@/lib/utils';
import { Check } from 'lucide-react';

/**
 * The installed app icon: the colour mark on a navy rounded tile, as on the home screen.
 * `installed` adds a green check badge in the corner.
 */
export function AppIcon({ className, installed }: { className?: string; installed?: boolean }) {
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center rounded-[22%] bg-brand-navy shadow-sm ring-1 ring-black/5 dark:ring-white/10', className ?? 'h-10 w-10')}>
      <BrandMark className="h-[62%] w-[62%]" />
      {installed && (
        <span className="absolute -bottom-1 -right-1 flex h-[42%] min-h-4 w-[42%] min-w-4 items-center justify-center rounded-full bg-emerald-500 text-white ring-2 ring-white dark:ring-slate-900">
          <Check className="h-[70%] w-[70%]" strokeWidth={3} />
        </span>
      )}
    </span>
  );
}

/** A small "Installed" pill. */
export function InstalledChip({ className, label = 'Installed' }: { className?: string; label?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30', className)}>
      <Check className="h-3 w-3" strokeWidth={3} />
      {label}
    </span>
  );
}
