import type { SyncResult, SyncStatusType } from "./sync-types";

/** Retry transient failures, but never overlap a running sync or revive a stopped timer. */
export function startAutoSyncScheduler(options: {
  intervalMs: number;
  getStatus: () => SyncStatusType;
  sync: () => Promise<SyncResult | null>;
}): () => void {
  let cancelled = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout>;
  const schedule = (base: number) => {
    timer = setTimeout(async () => {
      if (cancelled) return;
      const status = options.getStatus();
      if (status === "idle" || status === "error") {
        try { failures = (await options.sync())?.success ? 0 : failures + 1; }
        catch { failures++; }
      }
      if (!cancelled) schedule(failures
        ? Math.min(300_000, 15_000 * 2 ** Math.min(failures - 1, 5))
        : options.intervalMs);
    }, base + Math.floor(Math.random() * Math.min(10_000, base * 0.1)));
  };
  schedule(10_000);
  return () => { cancelled = true; clearTimeout(timer); };
}
