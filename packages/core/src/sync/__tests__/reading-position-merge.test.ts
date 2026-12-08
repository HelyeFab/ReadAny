import { describe, expect, it } from "vitest";
import { mergeReadingPosition } from "../reading-position-merge";

describe("mergeReadingPosition", () => {
  const local = { id: "book-1", progress: 0.8, current_cfi: "page-80", progress_updated_at: 2000 };
  const peer = { id: "book-1", progress: 0.4, progress_updated_at: 5000 };

  it("applies percentage-only progress and omits the CFI key", () => {
    const result = mergeReadingPosition(peer, local, false);
    expect(result).toEqual({ record: peer, positionChanged: true });
    expect(result.record).not.toHaveProperty("current_cfi");
  });

  it("treats an empty CFI as absent even when remote metadata wins", () => {
    const metadata = { title: "Peer title", updated_at: 6000 };
    const absent = mergeReadingPosition({ ...peer, ...metadata }, local, true);
    const empty = mergeReadingPosition({ ...peer, ...metadata, current_cfi: "" }, local, true);
    expect(empty).toEqual(absent);
    expect(empty.record).not.toHaveProperty("current_cfi");
    expect(empty.positionChanged).toBe(true);
  });

  it("uses the position clock ahead of the metadata clock and keeps local position on ties", () => {
    expect(mergeReadingPosition(peer, local, false).positionChanged).toBe(true);
    for (const clock of [1000, 2000]) {
      expect(mergeReadingPosition({ ...peer, updated_at: 9000, progress_updated_at: clock }, local, false))
        .toEqual({ record: local, positionChanged: false });
    }
  });

  it("falls back to the metadata clock and skips undated progress", () => {
    const remote = { id: peer.id, progress: peer.progress };
    expect(mergeReadingPosition(remote, local, false).positionChanged).toBe(false);
    const result = mergeReadingPosition({ ...remote, updated_at: 5000 }, local, false);
    expect(result).toEqual({ record: peer, positionChanged: true });
  });

  it.each([undefined, "0.4"])("skips nonnumeric progress (%s) even when forced", (progress) => {
    const remote = { ...peer, progress, current_cfi: "page-40" };
    expect(mergeReadingPosition(remote, local, false, true))
      .toEqual({ record: local, positionChanged: false });
  });

  it("forces an older percentage-only position to apply", () => {
    const remote = { ...peer, progress_updated_at: 1000 };
    const result = mergeReadingPosition(remote, local, false, true);
    expect(result).toEqual({ record: remote, positionChanged: true });
    expect(result.record).not.toHaveProperty("current_cfi");
  });

  it("keeps winning remote metadata alongside the newer local position", () => {
    const metadata = { title: "New title", updated_at: 6000 };
    const remote = { ...peer, ...metadata, current_cfi: "page-40", progress_updated_at: 1000 };
    expect(mergeReadingPosition(remote, local, true))
      .toEqual({ record: { ...local, ...metadata }, positionChanged: false });
  });
});
