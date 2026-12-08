/** Metadata edits and reading movement have independent clocks. */
export function mergeReadingPosition(
  remote: Record<string, unknown>, local: Record<string, unknown>, metadataWins: boolean, force = false,
): { record: Record<string, unknown>; positionChanged: boolean } {
  // position_updated_at: the same clock under the name the Nov 2026 mate builds used.
  const remoteClock = Number(remote.progress_updated_at ?? remote.position_updated_at ?? remote.updated_at ?? 0);
  const localClock = Number(local.progress_updated_at ?? local.updated_at ?? 0);
  const positionWins = force || remoteClock > localClock;
  const hasPosition = typeof remote.progress === "number"
    && (remote.current_cfi === undefined || typeof remote.current_cfi === "string");
  const positionChanged = hasPosition && positionWins;
  const record = metadataWins ? { ...remote } : { id: remote.id } as Record<string, unknown>;
  const winner = positionChanged ? remote : local;
  if (typeof winner.progress === "number") record.progress = winner.progress;
  if (typeof winner.current_cfi === "string" && winner.current_cfi !== "") {
    record.current_cfi = winner.current_cfi;
  } else {
    delete record.current_cfi;
  }
  record.progress_updated_at = positionChanged ? remoteClock : localClock;
  return { record, positionChanged };
}
