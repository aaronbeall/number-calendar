/**
 * Persistent storage asks the browser not to clear this site's data on its own (when the disk is low,
 * or on iPhone after about a week without a visit). Chrome and Edge grant it quietly based on how the
 * site is used, Safari grants it to sites people use (and Home Screen apps are never cleared), and
 * Firefox asks the person. So we only ask once there is data worth keeping.
 */
export type StorageProtection = 'persisted' | 'best-effort' | 'unsupported';

export interface StorageStatus {
  protection: StorageProtection;
  usage?: number;
  quota?: number;
}

function storageApi(): StorageManager | undefined {
  return typeof navigator !== 'undefined' ? navigator.storage : undefined;
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const storage = storageApi();
  if (!storage?.persisted) return { protection: 'unsupported' };
  try {
    const [persisted, estimate] = await Promise.all([
      storage.persisted(),
      storage.estimate ? storage.estimate().catch(() => undefined) : Promise.resolve(undefined),
    ]);
    return {
      protection: persisted ? 'persisted' : 'best-effort',
      usage: estimate?.usage,
      quota: estimate?.quota,
    };
  } catch {
    return { protection: 'unsupported' };
  }
}

let pending: Promise<boolean> | null = null;

/** Asks for persistent storage, at most once per page load. Resolves to whether it's granted. */
export function requestPersistentStorage(): Promise<boolean> {
  const storage = storageApi();
  if (!storage?.persist || !storage.persisted) return Promise.resolve(false);
  if (!pending) {
    pending = (async () => {
      try {
        if (await storage.persisted()) return true;
        return await storage.persist();
      } catch {
        return false;
      }
    })();
  }
  return pending;
}
