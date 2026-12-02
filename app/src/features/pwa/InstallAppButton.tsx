import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { Download } from 'lucide-react';
import { useInstallApp } from './useInstallApp';

/**
 * Header button that installs the app: a green pill, labelled on wider screens and icon-only on phones.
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
            size="sm"
            onClick={installApp.install}
            aria-label="Install app"
            className={cn("relative h-8 gap-1.5 rounded-full px-2 sm:px-3 text-emerald-800 bg-emerald-50 ring-1 ring-emerald-600/20 hover:bg-emerald-100 hover:text-emerald-900 dark:text-emerald-300 dark:bg-emerald-500/10 dark:ring-emerald-400/30 dark:hover:bg-emerald-500/20", className)}
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline text-xs font-semibold">Install app</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>Install Numbers Go Up. It works offline.</TooltipContent>
      </Tooltip>
      {installApp.dialog}
    </>
  );
}
