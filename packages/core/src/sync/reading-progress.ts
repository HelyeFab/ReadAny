/** Positions waiting for durable storage. Sync must flush these before taking a snapshot. */
import { updateBook } from "../db/book-queries";
import { runWithDbRetry } from "../db/write-retry";

type Position = { bookId: string; currentCfi: string; progress: number; progressUpdatedAt: number };
const pending = new Map<string, Position>();
let active: Promise<void> | null = null;
let revision = 0;
export function getReadingProgressRevision(): number { return revision; }
export function stageReadingProgress(position: Position): void {
  pending.set(position.bookId, position);
  revision++;
}
export function flushReadingProgress(): Promise<void> {
  if (active) return active;
  active = (async () => {
    while (pending.size) {
      const [id, position] = pending.entries().next().value!;
      await runWithDbRetry(() => updateBook(id, {
        currentCfi: position.currentCfi,
        progress: position.progress,
        progressUpdatedAt: position.progressUpdatedAt,
      }), { waitForSync: false });
      if (pending.get(id) === position) pending.delete(id);
    }
  })().finally(() => { active = null; });
  return active;
}
