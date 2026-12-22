import { supabase } from "@/integrations/supabase/client";
import type { UsageEvent } from "@/utils/scientificMetrics";

const REPEAT_WINDOW_MS = 30_000;

/**
 * Reports one article usage event. Repeats within 30 seconds are not sent,
 * and the backend applies the same rule and excludes automated agents.
 */
export function trackArticleUsage(articleId: string, event: UsageEvent, onRecorded?: () => void) {
  try {
    const key = `mnj-usage:${articleId}:${event}`;
    const last = Number(sessionStorage.getItem(key) ?? 0);
    if (Date.now() - last < REPEAT_WINDOW_MS) return;
    sessionStorage.setItem(key, String(Date.now()));
  } catch {
    // Storage may be unavailable; the backend still ignores repeats.
  }
  void supabase.functions
    .invoke("scientific-metrics", { body: { action: "track", articleId, event } })
    .then(({ data, error }) => {
      if (!error && data?.counted) onRecorded?.();
    })
    .catch(() => undefined);
}
