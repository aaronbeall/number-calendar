import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { InstallHelpDialog } from './InstallHelpDialog';
import { getInstallMethod, getPlatform, installedPlaceName, promptInstall, useInstallState } from './install';

/**
 * Install support for buttons, banners and menus. Render `dialog` somewhere in the tree.
 *
 * - `canInstall`: one tap installs, or shows short Add to Home Screen steps (Chrome, Edge, Android, iOS)
 * - `canExplain`: there's at least a way to install from the browser's own menu
 * - `isInstalled`: installed on this device (`isStandalone` when running as the app right now)
 */
export function useInstallApp() {
  const state = useInstallState();
  const method = useMemo(() => getInstallMethod(state), [state]);
  const [helpOpen, setHelpOpen] = useState(false);

  const install = useCallback(async () => {
    if (method === 'prompt') {
      const accepted = await promptInstall();
      if (accepted) {
        toast.success('Numbers Go Up is installed', { description: `Open it from your ${installedPlaceName()}.` });
      }
      return;
    }
    setHelpOpen(true);
  }, [method]);

  const dialog = <InstallHelpDialog method={method} open={helpOpen} onOpenChange={setHelpOpen} />;

  const isStandalone = state === 'standalone';
  const isInstalled = isStandalone || state === 'installed';
  return {
    state,
    method,
    platform: getPlatform(),
    isStandalone,
    isInstalled,
    canInstall: !isInstalled && (method === 'prompt' || method === 'ios'),
    canExplain: !isInstalled && method !== 'none',
    install,
    dialog,
  };
}
