import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Download, EllipsisVertical, Info, MonitorDown, PlusSquare, Share } from 'lucide-react';
import type { ReactNode } from 'react';
import { AppIcon } from './AppIcon';
import { getBrowser, getPlatform, type InstallMethod } from './install';

type Step = { icon: ReactNode; text: ReactNode };

function stepsFor(method: InstallMethod): { steps: Step[]; note?: ReactNode } {
  const platform = getPlatform();
  const browser = getBrowser();
  if (method === 'ios') {
    return {
      steps: [
        { icon: <Share className="h-4 w-4 text-blue-500" />, text: <>Tap the <strong>Share</strong> button in the toolbar.</> },
        { icon: <PlusSquare className="h-4 w-4" />, text: <>Choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</> },
      ],
      note: <>On iPhone and iPad the installed app keeps its own data, separate from Safari. To bring calendars across, export them here and import them in the app.</>,
    };
  }
  if (method === 'manual' && browser === 'safari') {
    return {
      steps: [
        { icon: <Share className="h-4 w-4 text-blue-500" />, text: <>Open the <strong>File</strong> menu, or click <strong>Share</strong> in the toolbar.</> },
        { icon: <PlusSquare className="h-4 w-4" />, text: <>Choose <strong>Add to Dock</strong>, then click <strong>Add</strong>.</> },
      ],
    };
  }
  if (method === 'manual' && platform === 'android') {
    return {
      steps: [
        { icon: <EllipsisVertical className="h-4 w-4" />, text: <>Open your browser's <strong>menu</strong>.</> },
        { icon: <Download className="h-4 w-4" />, text: <>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</> },
      ],
    };
  }
  if (method === 'manual') {
    return {
      steps: [
        { icon: <MonitorDown className="h-4 w-4" />, text: <>Click the <strong>install</strong> icon at the right end of the address bar.</> },
        { icon: <EllipsisVertical className="h-4 w-4" />, text: <>Or open the browser menu and choose <strong>Install Numbers Go Up</strong> (in Chrome it's under <strong>Cast, save and share</strong>).</> },
      ],
    };
  }
  return {
    steps: [
      { icon: <Info className="h-4 w-4" />, text: <>This browser can't install web apps. Open Numbers Go Up in <strong>Chrome</strong>, <strong>Edge</strong> or <strong>Safari</strong> to install it.</> },
    ],
    note: <>It still works offline right here, and your data stays on this device either way.</>,
  };
}

/** Explains how to install when the browser has no install dialog to show. */
export function InstallHelpDialog({ method, open, onOpenChange }: { method: InstallMethod; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { steps, note } = stepsFor(method);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <AppIcon className="mx-auto mb-2 h-14 w-14" />
          <DialogTitle className="text-center">Install Numbers Go Up</DialogTitle>
          <DialogDescription className="text-center">
            Open it like any other app. It works offline, and your data stays on this device.
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
          {steps.map((step, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">{step.icon}</span>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        {note && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">{note}</p>}
        <DialogFooter>
          <Button className="w-full" onClick={() => onOpenChange(false)}>Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
