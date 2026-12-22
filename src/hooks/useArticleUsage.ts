import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { UsageRow } from "@/utils/scientificMetrics";

/** All public aggregate counts share one request across manuscript cards. */
export function useArticleUsage() {
  return useQuery({
    queryKey: ["article-usage-totals"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("article_usage_totals");
      if (error) throw error;
      return (data ?? []) as UsageRow[];
    },
    staleTime: 30_000,
  });
}