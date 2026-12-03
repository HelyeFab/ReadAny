import { afterEach, describe, it, expect, vi } from "vitest";
import { startAutoSyncScheduler } from "./auto-sync-scheduler";
import type { SyncResult } from "./sync-types";
const success = { success: true } as SyncResult;
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
describe("automatic sync retries", () => {
  it("recovers from an error status instead of permanently stopping", async () => {
    vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0);
    const sync = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(success);
    const stop = startAutoSyncScheduler({ intervalMs: 60000, getStatus: () => "error", sync });
    await vi.advanceTimersByTimeAsync(10000);
    expect(sync).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(15000);
    expect(sync).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(60000);
    expect(sync).toHaveBeenCalledTimes(3);
    stop();
    await vi.advanceTimersByTimeAsync(300000);
    expect(sync).toHaveBeenCalledTimes(3);
  });
  it("does not overlap a busy sync or restart after cancellation during an await", async () => {
    vi.useFakeTimers(); vi.spyOn(Math, "random").mockReturnValue(0);
    let busy = true;
    let release!: (result: SyncResult) => void;
    const sync = vi.fn(() => new Promise<SyncResult>(resolve => { release = resolve; }));
    const stop = startAutoSyncScheduler({ intervalMs: 60000, getStatus: () => busy ? "syncing-files" : "idle", sync });
    await vi.advanceTimersByTimeAsync(10000);
    expect(sync).not.toHaveBeenCalled();
    busy = false;
    await vi.advanceTimersByTimeAsync(60000);
    expect(sync).toHaveBeenCalledTimes(1);
    stop(); release(success);
    await vi.advanceTimersByTimeAsync(300000);
    expect(sync).toHaveBeenCalledTimes(1);
  });
});
