import BuyMeACoffeeIcon from '@/assets/buymeacoffee.svg?react';
import PatreonIcon from '@/assets/patreon.svg?react';
import { BrandMark } from '@/components/brand/Brand';
import { ThemeSegmented } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useTheme } from '@/components/ThemeProvider';
import { AppIcon, InstalledChip } from '@/features/pwa/AppIcon';
import { useInstallApp } from '@/features/pwa/useInstallApp';
import { isUpdatesSignupConfigured, subscribeToUpdates } from '@/features/updates/subscribe';
import { useHint } from '@/hooks/useHint';
import { usePreference } from '@/hooks/usePreference';
import { PRIVACY_URL, SHARE_URL, SUPPORT_EMAIL, supportMailto, TERMS_URL, WEBSITE_URL } from '@/lib/site';
import { getDismissedHints, resetHints, resetPreferences, UI_PREFS, UI_STATE_EVENT } from '@/lib/ui-state';
import { cn } from '@/lib/utils';
import { AppWindow, Bell, Check, Globe, Heart, Info, Lightbulb, LifeBuoy, RefreshCw, RotateCcw, Settings2, Share2, User, Waves } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

const PATREON_URL = 'https://patreon.com/metamodernmonkey';
const COFFEE_URL = 'https://buymeacoffee.com/metamodernmonkey';

const groupLabel = 'px-2 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500';
const itemIcon = 'h-4 w-4 text-slate-500 dark:text-slate-400';

export function UserMenu() {
  const [openSync, setOpenSync] = useState(false);
  const [openAbout, setOpenAbout] = useState(false);
  const [openPreferences, setOpenPreferences] = useState(false);
  const [openSubscribe, setOpenSubscribe] = useState(false);
  const installApp = useInstallApp();
  const signup = useHint('updatesSignup');

  const handleShare = async () => {
    try {
      await navigator.share({
        title: 'Numbers Go Up',
        text: 'A calendar for numberphiles - Track your daily numbers and visualize your progress!',
        url: SHARE_URL,
      });
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Share failed:', err);
      }
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="User menu">
            <User className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className="w-72 max-w-[calc(100vw-1rem)] p-1.5">
          {/* Identity: what this app is, and the promise that comes with it */}
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            {installApp.isInstalled
              ? <AppIcon className="h-9 w-9 flex-shrink-0" installed />
              : <BrandMark className="h-9 w-9 flex-shrink-0" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">Numbers Go Up</span>
              </div>
              {installApp.isInstalled ? (
                <InstalledChip className="mt-1" label={installApp.isStandalone ? 'Installed app' : 'Installed on this device'} />
              ) : (
                <p className="text-xs leading-snug text-slate-500 dark:text-slate-400">Free. No account. Data stays on this device.</p>
              )}
            </div>
          </div>

          {/* Appearance: inline, so switching doesn't close the menu */}
          <div className="px-2 pt-1 pb-2">
            <ThemeSegmented />
          </div>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuItem className="gap-2.5" onSelect={() => setOpenPreferences(true)}>
              <Settings2 className={itemIcon} />
              Preferences
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2.5" onSelect={() => setOpenSync(true)}>
              <RefreshCw className={itemIcon} />
              Sync data
              <MenuTag>Soon</MenuTag>
            </DropdownMenuItem>
            {installApp.canExplain && (
              <DropdownMenuItem className="gap-2.5" onSelect={installApp.install}>
                <AppWindow className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Install app
                <MenuTag tone="emerald">Offline</MenuTag>
              </DropdownMenuItem>
            )}
            {typeof navigator.share === 'function' && (
              <DropdownMenuItem className="gap-2.5" onSelect={handleShare}>
                <Share2 className={itemIcon} />
                Share Numbers Go Up
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuLabel className={groupLabel}>Stay in touch</DropdownMenuLabel>
            <DropdownMenuItem className="gap-2.5" onSelect={() => setOpenSubscribe(true)}>
              <Bell className={itemIcon} />
              Get updates by email
              {signup.dismissed && <Check className="ml-auto h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-label="Signed up" />}
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2.5" asChild>
              <a href={supportMailto()} className="flex w-full items-center">
                <LifeBuoy className={itemIcon} />
                Contact support
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2.5" asChild>
              <a href={WEBSITE_URL} className="flex w-full items-center">
                <Globe className={itemIcon} />
                Website
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem className="gap-2.5" onSelect={() => setOpenAbout(true)}>
              <Info className={itemIcon} />
              About
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          {/* Support: a quiet, distinct block rather than two more rows */}
          <DropdownMenuGroup>
            <DropdownMenuLabel className={cn(groupLabel, 'flex items-center gap-1.5')}>
              <Heart className="h-3 w-3 text-rose-500" /> Keep it free
            </DropdownMenuLabel>
            <div className="grid grid-cols-2 gap-1.5 px-1 pb-1">
              <DropdownMenuItem asChild className="justify-center gap-2 rounded-md border border-slate-200 py-2 text-xs font-medium dark:border-slate-700">
                <a href={PATREON_URL} target="_blank" rel="noopener noreferrer">
                  <PatreonIcon className="h-3.5 w-3.5 text-pink-600" /> Patreon
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="justify-center gap-2 rounded-md border border-slate-200 py-2 text-xs font-medium dark:border-slate-700">
                <a href={COFFEE_URL} target="_blank" rel="noopener noreferrer">
                  <BuyMeACoffeeIcon className="h-3.5 w-3.5 text-amber-600" /> Buy a coffee
                </a>
              </DropdownMenuItem>
            </div>
          </DropdownMenuGroup>

          <div className="mt-1 flex items-center justify-center gap-3 border-t border-slate-100 px-2 pt-2 pb-1 text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500">
            <a href={TERMS_URL} className="hover:text-slate-700 hover:underline dark:hover:text-slate-300">Terms</a>
            <span aria-hidden>·</span>
            <a href={PRIVACY_URL} className="hover:text-slate-700 hover:underline dark:hover:text-slate-300">Privacy</a>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      {installApp.dialog}

      <PreferencesDialog open={openPreferences} onOpenChange={setOpenPreferences} />
      <SubscribeDialog open={openSubscribe} onOpenChange={setOpenSubscribe} />

      {/* Sync Data Dialog */}
      <Dialog open={openSync} onOpenChange={setOpenSync}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Sync Data</DialogTitle>
            <DialogDescription>
              Sync across devices is coming soon. For now, you can export and import your data from the dataset menu.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* About Dialog */}
      <Dialog open={openAbout} onOpenChange={setOpenAbout}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3">
                <BrandMark className="h-7 w-7" />
                <DialogTitle>About Numbers Go Up</DialogTitle>
                {installApp.isInstalled && <InstalledChip />}
              </div>
            </div>
            <DialogDescription>
              Numbers Go Up is crafted by
              {' '}<a href="https://metamodernmonkey.com" target="_blank" rel="noopener noreferrer" className="underline font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Meta Modern Monkey</a>
              {' '}for people who love numbers, calendars, and the motivation to keep improving — and to celebrate the wins that come with reaching your goals.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
            <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3">
              <p>
                Privacy-first: no accounts, and your data stays on your device.
              </p>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3">
              <p>
                Free for any use. If you find it helpful, your support keeps it free for everyone.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={PATREON_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-2 py-1 rounded-md hover:bg-pink-50 dark:hover:bg-pink-900/20 transition-colors"
                >
                  <PatreonIcon className="h-4 w-4 text-pink-600" />
                  <span className="font-medium">Become a Patreon Member</span>
                </a>
                <a
                  href={COFFEE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-2 py-1 rounded-md hover:bg-yellow-50 dark:hover:bg-yellow-900/20 transition-colors"
                >
                  <BuyMeACoffeeIcon className="h-4 w-4 text-yellow-600" />
                  <span className="font-medium">Buy Me a Coffee</span>
                </a>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>&copy; {new Date().getFullYear()} <a href="https://metamodernmonkey.com" target="_blank" rel="noopener noreferrer" className="underline font-medium hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Meta Modern Monkey</a></span>
              <a href={supportMailto()} className="underline hover:text-blue-600 dark:hover:text-blue-400 transition-colors">{SUPPORT_EMAIL}</a>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <a href={TERMS_URL} className="underline hover:text-blue-600 dark:hover:text-blue-400">Terms of Service</a>
              <a href={PRIVACY_URL} className="underline hover:text-blue-600 dark:hover:text-blue-400">Privacy Policy</a>
            </div>
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MenuTag({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'emerald' }) {
  return (
    <span
      className={cn(
        'ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        tone === 'emerald'
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
      )}
    >
      {children}
    </span>
  );
}

/** Keeps a count of dismissed hints current while Preferences is open. */
function useDismissedHintCount() {
  const [count, setCount] = useState(() => getDismissedHints().length);
  useEffect(() => {
    const sync = () => setCount(getDismissedHints().length);
    window.addEventListener(UI_STATE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(UI_STATE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return count;
}

function PrefSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{title}</h3>
      <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {children}
      </div>
    </section>
  );
}

function PrefRow({ icon, label, description, htmlFor, children }: { icon: ReactNode; label: string; description: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-3">
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <Label htmlFor={htmlFor} className="text-sm font-medium">{label}</Label>
        <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function PreferencesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { setTheme } = useTheme();
  const [reduceMotion, setReduceMotion] = usePreference(UI_PREFS.reduceMotion.key, UI_PREFS.reduceMotion.default);
  const [showTips, setShowTips] = usePreference(UI_PREFS.showTips.key, UI_PREFS.showTips.default);
  const dismissedHints = useDismissedHintCount();

  const handleResetHints = () => {
    resetHints();
    toast.success('Hints reset', { description: 'Tips and banners you dismissed will show again.' });
  };

  const handleRestoreDefaults = () => {
    resetPreferences();
    resetHints();
    setTheme('system');
    toast.success('Preferences restored', { description: 'Theme, motion, tips and hints are back to their defaults.' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Preferences</DialogTitle>
          <DialogDescription>Saved on this device. Your data isn't affected.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-1">
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Appearance</h3>
            <ThemeSegmented size="md" />
          </section>

          <PrefSection title="Experience">
            <PrefRow
              icon={<Waves className="h-4 w-4" />}
              label="Reduce motion"
              description="Turn off animations and transitions."
              htmlFor="pref-motion"
            >
              <Switch id="pref-motion" checked={reduceMotion} onCheckedChange={setReduceMotion} />
            </PrefRow>
            <PrefRow
              icon={<Lightbulb className="h-4 w-4" />}
              label="Tips and suggestions"
              description="Show helpful hints, like the install app banner."
              htmlFor="pref-tips"
            >
              <Switch id="pref-tips" checked={showTips} onCheckedChange={setShowTips} />
            </PrefRow>
          </PrefSection>

          <PrefSection title="Reset">
            <PrefRow
              icon={<RotateCcw className="h-4 w-4" />}
              label="Dismissed hints"
              description={dismissedHints > 0
                ? `${dismissedHints === 1 ? '1 hint is' : `${dismissedHints} hints are`} hidden. Show ${dismissedHints === 1 ? 'it' : 'them'} again.`
                : 'Nothing dismissed. Hints you close will be listed here.'}
            >
              <Button variant="outline" size="sm" onClick={handleResetHints} disabled={dismissedHints === 0}>
                Reset
              </Button>
            </PrefRow>
            <div className="flex items-center justify-between gap-3 p-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">Put every preference back to its default.</p>
              <Button variant="ghost" size="sm" className="text-rose-600 hover:text-rose-700 dark:text-rose-400" onClick={handleRestoreDefaults}>
                Restore defaults
              </Button>
            </div>
          </PrefSection>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button">Done</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SubscribeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const signup = useHint('updatesSignup');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const configured = isUpdatesSignupConfigured();

  useEffect(() => {
    if (!open) {
      setStatus('idle');
      setErrorMessage('');
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrorMessage('');
    try {
      await subscribeToUpdates(email);
      signup.dismiss();
      setStatus('success');
      setEmail('');
    } catch (error) {
      console.error('Subscribe error:', error);
      setStatus('error');
      setErrorMessage(navigator.onLine === false
        ? "You're offline. Connect and try again."
        : 'Something went wrong. Please try again.');
    }
  };

  const done = status === 'success';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-1 flex h-10 w-10 items-center justify-center rounded-full sm:mx-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            {done ? <Check className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
          </div>
          <DialogTitle>{done ? "You're on the list" : 'Get updates by email'}</DialogTitle>
          <DialogDescription>
            {done
              ? 'Check your inbox to confirm. We only write when there is something new worth sharing.'
              : 'An occasional note when new features ship. No spam, unsubscribe any time.'}
          </DialogDescription>
        </DialogHeader>

        {!done && (
          <form onSubmit={handleSubmit} className="grid gap-4">
            {signup.dismissed && status === 'idle' && (
              <p className="flex items-center gap-2 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300">
                <Check className="h-4 w-4 flex-shrink-0" /> You signed up from this device. Add another address below.
              </p>
            )}
            {!configured && (
              <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                Email updates aren't open yet. Check back soon.
              </p>
            )}
            <div className="grid gap-2">
              <Label htmlFor="subscribe-email" className="text-sm">Email</Label>
              <Input
                id="subscribe-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={status === 'loading' || !configured}
              />
            </div>
            {status === 'error' && (
              <div className="rounded-md bg-red-50 dark:bg-red-900/20 p-3 text-sm text-red-700 dark:text-red-400">
                {errorMessage}
              </div>
            )}
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              We use EmailOctopus to send updates. Your calendar data never leaves this device.
              {' '}<a href={PRIVACY_URL} className="underline hover:text-slate-700 dark:hover:text-slate-200">Privacy policy</a>
            </p>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">Cancel</Button>
              </DialogClose>
              <Button type="submit" disabled={status === 'loading' || !email || !configured}>
                {status === 'loading' ? 'Signing up…' : 'Sign up'}
              </Button>
            </DialogFooter>
          </form>
        )}

        {done && (
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button">Done</Button>
            </DialogClose>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
