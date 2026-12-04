import { nanoid } from 'nanoid';

const DEVICE_ID_KEY = 'ngu:device-id';
let cached: string | null = null;

/**
 * A random id for this browser's copy of the data. It stamps every change, so merges can tell copies
 * apart and break ties the same way everywhere. Not tied to a person and never sent anywhere on its own.
 */
export function getDeviceId(): string {
  if (cached) return cached;
  try {
    const stored = localStorage.getItem(DEVICE_ID_KEY);
    if (stored) return (cached = stored);
    const id = nanoid(12);
    localStorage.setItem(DEVICE_ID_KEY, id);
    return (cached = id);
  } catch {
    // Storage blocked: still stamp changes consistently for this page load
    return (cached = nanoid(12));
  }
}
