/**
 * Shared auto-sync hook — load config, trigger on startup (delayed), and periodically.
 * Used by both desktop (Tauri) and mobile (Expo) apps.
 *
 * @param onSyncComplete Optional callback when a download sync completes (e.g., to reload the library)
 */
import { useEffect, useRef } from "react";
import { startAutoSyncScheduler } from "../sync/auto-sync-scheduler";
import { useSyncStore } from "../stores/sync-store";

function hasAutoSync(config: unknown): config is { autoSync: boolean; syncIntervalMins?: number } {
  return typeof config === "object" && config !== null && "autoSync" in config;
}

export function useAutoSync(onSyncComplete?: () => void) {
  const config = useSyncStore((s) => s.config);
  const isConfigured = useSyncStore((s) => s.isConfigured);
  const syncNow = useSyncStore((s) => s.syncNow);
  const loadConfig = useSyncStore((s) => s.loadConfig);
  const status = useSyncStore((s) => s.status);
  const lastResult = useSyncStore((s) => s.lastResult);
  const statusRef = useRef(status);
  statusRef.current = status;

  // Load config on mount
  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // Refresh library after a successful sync (including position-only updates)
  useEffect(() => {
    if (lastResult?.success) onSyncComplete?.();
  }, [lastResult, onSyncComplete]);

  // Desktop/web foreground transitions. Native AppState is handled by the
  // Expo root; it has no DOM visibility API.
  useEffect(() => {
    if (!isConfigured || !hasAutoSync(config) || !config.autoSync ||
        typeof document === "undefined" || typeof window === "undefined") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const resume = () => {
      if (document.visibilityState === "hidden") return;
      clearTimeout(timer);
      timer = setTimeout(() => { void syncNow().catch((error) => console.warn("[Sync] Foreground sync failed", error)); }, 500);
    };
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [isConfigured, config, syncNow]);

  // Delayed startup sync + periodic sync
  useEffect(() => {
    const autoSyncEnabled = hasAutoSync(config) && config.autoSync;

    if (!isConfigured || !autoSyncEnabled) return;
    const intervalMs = (hasAutoSync(config) ? config.syncIntervalMins || 30 : 30) * 60 * 1000;
    return startAutoSyncScheduler({ intervalMs, getStatus: () => statusRef.current, sync: syncNow });

  }, [isConfigured, config, syncNow]);
}
