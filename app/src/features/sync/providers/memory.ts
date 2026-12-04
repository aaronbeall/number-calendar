import { SyncConflictError, type SyncProvider } from '../engine';
import type { SyncSnapshot } from '../snapshot';

/**
 * Keeps the shared copy in memory. The reference for what a real provider (Dropbox, a server) does,
 * and what the tests sync through.
 */
export class MemoryProvider implements SyncProvider {
  readonly id = 'memory';
  readonly name = 'Memory';
  private stored: string | null = null;
  private rev = 0;
  /** Runs before each push, so tests can simulate another device writing in between. */
  beforePush?: () => void;

  async pull() {
    return {
      snapshot: this.stored ? (JSON.parse(this.stored) as SyncSnapshot) : null,
      revision: this.stored ? String(this.rev) : null,
    };
  }

  async push(snapshot: SyncSnapshot, expectedRevision: string | null) {
    this.beforePush?.();
    const current = this.stored ? String(this.rev) : null;
    if (current !== expectedRevision) throw new SyncConflictError();
    this.stored = JSON.stringify(snapshot);
    this.rev++;
    return { revision: String(this.rev) };
  }

  /** Writes directly, as another device would. */
  overwrite(snapshot: SyncSnapshot) {
    this.stored = JSON.stringify(snapshot);
    this.rev++;
  }
}
