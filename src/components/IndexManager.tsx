import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useJournalIndexes } from "@/hooks/useJournalIndexes";
import { indexInputSchema, type JournalIndex, type IndexInput } from "@/lib/journalIndexes";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { toast } from "sonner";

const empty: IndexInput = { slug: "", name: "", description: "", profile_url: "", logo_url: "", status: "registered", metric_label: "", metric_value: null, metric_source_url: "", metric_checked_on: null };
export default function IndexManager() {
  const query = useJournalIndexes();
  const client = useQueryClient();
  const [id, setId] = useState<string | null>(null);
  const [form, setForm] = useState<IndexInput>({ ...empty });
  const [saveError, setSaveError] = useState("");
  const reset = () => { setId(null); setForm({ ...empty }); setSaveError(""); };
  const save = useMutation({
    mutationFn: async () => {
      setSaveError("");
      const parsed = indexInputSchema.safeParse(form);
      if (!parsed.success) throw new Error(parsed.error.issues[0].message);
      const value = parsed.data as IndexInput;
      const request = id ? supabase.from("journal_indexes").update(value).eq("id", id) : supabase.from("journal_indexes").insert(value);
      const { error, data } = await request.select("id").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { client.invalidateQueries({ queryKey: ["journal-indexes"] }); reset(); toast.success("Index entry saved"); },
    onError: (error: Error) => { setSaveError(error.message); },
  });
  const remove = useMutation({
    mutationFn: async (entry: JournalIndex) => {
      const { error, data } = await supabase.from("journal_indexes").delete().eq("id", entry.id).select("id").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { client.invalidateQueries({ queryKey: ["journal-indexes"] }); reset(); toast.success("Index entry removed"); },
    onError: (error: Error) => toast.error(error.message),
  });
  const field = (key: keyof IndexInput, label: string, type = "text") => <div><Label htmlFor={`index-${key}`}>{label}</Label><Input id={`index-${key}`} type={type} value={form[key] === null ? "" : String(form[key])} onChange={e => setForm({ ...form, [key]: key === "metric_value" ? (e.target.value === "" ? null : Number(e.target.value)) : key === "metric_checked_on" ? (e.target.value || null) : e.target.value })} /></div>;
  return <Card className="mb-6"><CardHeader><CardTitle>Manage journal indexes</CardTitle><p className="text-sm text-muted-foreground">Add official profile and logo addresses. Mark an entry Indexed only after confirmation. Metrics need a verified source and checked date; leaving a value empty shows “Not yet available”. OpenAlex journal metrics are checked manually from this administrator page for the confirmed journal profile. Other indexes need a provider-specific connection when their public service is available; adding a profile alone does not connect them.</p><Link className="text-primary underline" to="/indexing">View public indexing page</Link></CardHeader><CardContent className="space-y-6">
    {query.isLoading && <p>Loading index entries…</p>}{query.isError && <p role="alert">Index entries could not be loaded. Try again before editing.</p>}
    {query.data?.map(entry => <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"><span>{entry.name} · {entry.status === "indexed" ? "Indexed" : "Registered"}</span><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" className="whitespace-normal" onClick={() => { setId(entry.id); setForm(entry); }}>Edit {entry.name}</Button><Button variant="outline" size="sm" className="whitespace-normal" disabled={save.isPending || remove.isPending} onClick={() => { if (window.confirm(`Remove ${entry.name} from the public directory?`)) remove.mutate(entry); }}>Remove {entry.name}</Button></div></div>)}
    <form onSubmit={e => { e.preventDefault(); save.mutate(); }} className="space-y-4">
      <h3 className="font-semibold">{id ? "Edit index entry" : "Add an index"}</h3>
      {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
      <div className="grid gap-4 sm:grid-cols-2">{field("name", "Index name")}{field("slug", "Unique identifier (e.g. openalex)")}{field("profile_url", "Journal profile URL", "url")}{field("logo_url", "Official logo URL (optional)", "url")}</div>
      <div><Label htmlFor="index-description">Description</Label><Textarea id="index-description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
      <div><Label htmlFor="index-status">Indexing status</Label><Select value={form.status} onValueChange={(status: IndexInput["status"]) => setForm({ ...form, status })}><SelectTrigger id="index-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="registered">Registered — indexing not confirmed</SelectItem><SelectItem value="indexed">Indexed — confirmed</SelectItem></SelectContent></Select></div>
      <fieldset className="space-y-3 rounded-md border p-4"><legend className="px-2 font-medium">Verified metric (optional)</legend><div className="grid gap-4 sm:grid-cols-2">{field("metric_label", "Metric label (e.g. h-index)")}{field("metric_value", "Verified metric value", "number")}{field("metric_source_url", "Metric source URL", "url")}{field("metric_checked_on", "Metric checked date", "date")}</div></fieldset>
      <div className="flex gap-3"><Button disabled={query.isError || query.isLoading || save.isPending || remove.isPending} type="submit">{save.isPending ? "Saving…" : "Save index entry"}</Button><Button type="button" variant="outline" onClick={reset}>Clear form</Button></div>
    </form>
  </CardContent></Card>;
}
