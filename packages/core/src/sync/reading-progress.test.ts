import { describe, it, expect, vi, beforeEach } from "vitest";
const { save } = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock("../db/book-queries", () => ({ updateBook: save }));
vi.mock("../db/write-retry", () => ({ runWithDbRetry: (fn: () => Promise<void>) => fn() }));
import { stageReadingProgress, flushReadingProgress } from "./reading-progress";
const position = (n: number) => ({ bookId: "b", progress: n / 100, currentCfi: `page-${n}`, progressUpdatedAt: n });
beforeEach(() => { save.mockReset().mockResolvedValue(undefined); });
describe("reading progress handoff", () => {
  it("drains the newest position staged during an outstanding save before resolving", async () => {
    let release!: () => void;
    save.mockImplementationOnce(() => new Promise<void>(resolve => { release = resolve; }));
    stageReadingProgress(position(10));
    const flushed = flushReadingProgress();
    stageReadingProgress(position(20));
    release();
    await flushed;
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith("b", expect.objectContaining({ currentCfi: "page-20" }));
  });
  it("retains failed saves for the next retry", async () => {
    stageReadingProgress(position(30));
    save.mockRejectedValueOnce(new Error("disk unavailable"));
    await expect(flushReadingProgress()).rejects.toThrow("disk unavailable");
    await flushReadingProgress();
    expect(save).toHaveBeenLastCalledWith("b", expect.objectContaining({ currentCfi: "page-30" }));
  });
});
