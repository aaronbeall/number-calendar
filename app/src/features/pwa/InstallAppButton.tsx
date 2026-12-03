import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Download } from 'lucide-react';
import { useInstallApp } from './useInstallApp';

/**
 * Header button that installs the app. A plain icon button like the theme toggle and user menu next
 * to it, with a small green dot (like the menu's notification dot) so it still catches the eye.
 * Hidden once installed, and wherever installing takes more than a tap.
 */
export function InstallAppButton({ className }: { className?: string }) {
  const installApp = useInstallApp();
  if (!installApp.canInstall) return null;
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={installApp.install}
            aria-label="Install app"
            className={cn('relative h-8 w-8', className)}
          >
            <Download className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Install app · works offline</TooltipContent>
      </Tooltip>
      {installApp.dialog}
    </>
  );
}
