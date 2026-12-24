import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { indexInputSchema, type JournalIndex, type IndexInput } from "@/lib/journalIndexes";

export function useJournalIndexes() {
  return useQuery({
    queryKey: ["journal-indexes"],
    queryFn: async () => {
      const entries: JournalIndex[] = [];
      for (let offset = 0; ;) {
        const { data, error } = await supabase.from("journal_indexes").select("*").order("slug").range(offset, offset + 99);
        if (error) throw error;
        if (!data.length) break;
        entries.push(...data.map(row => ({ ...(indexInputSchema.parse(row) as IndexInput), id: row.id })));
        offset += data.length;
      }
      return entries;
    },
    staleTime: 60_000,
  });
}
