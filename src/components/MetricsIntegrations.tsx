import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { OAI_BASE_URL, OAI_METADATA_FORMATS } from "@/lib/openMetadata";

type Key = "openaire_usagecounts" | "openalex" | "opencitations";
interface Integration {
  key: Key;
  enabled: boolean;
  config: { siteId?: string; token?: string } | null;
  updated_at: string;
}

const CITATION_SOURCES: { key: Key; name: string; detail: string }[] = [
  { key: "openalex", name: "OpenAlex", detail: "Open citation index, free of charge. Matches articles by registered DOI." },
  { key: "opencitations", name: "OpenCitations", detail: "Open citation index, free of charge. Matches articles by registered DOI." },
];

const MetricsIntegrations = () => {
  const queryClient = useQueryClient();
  const [siteId, setSiteId] = useState("");
  const [token, setToken] = useState("");

  const { data: integrations = [], isLoading, isError } = useQuery({
    queryKey: ["metrics-integrations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("metrics_integrations").select("key,enabled,config,updated_at");
      if (error) throw error;
      return (data ?? []) as unknown as Integration[];
    },
  });
  const byKey = (key: Key) => integrations.find((i) => i.key === key);
  const openaire = byKey("openaire_usagecounts");

  useEffect(() => {
    setSiteId(openaire?.config?.siteId ?? "");
    setToken(openaire?.config?.token ?? "");
  }, [openaire?.config?.siteId, openaire?.config?.token]);

  const save = useMutation({
    mutationFn: async (change: { key: Key; enabled: boolean; config?: Integration["config"] }) => {
      const { data: auth } = await supabase.auth.getUser();
      const { error } = await supabase
        .from("metrics_integrations")
        .update({
          enabled: change.enabled,
          ...(change.config ? { config: change.config } : {}),
          updated_at: new Date().toISOString(),
          updated_by: auth.user?.id ?? null,
        })
        .eq("key", change.key);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["metrics-integrations"] });
      toast.success("Integration settings saved");
    },
    onError: (error: Error) => toast.error(`Settings were not saved: ${error.message}`),
  });

  const refresh = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("scientific-metrics", {
        body: { action: "refresh_citations" },
      });
      if (error) throw error;
      return data as { sources: string[]; articlesWithDoi: number; updated: number; unavailable: number };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["article-citation-counts"] });
      if (result.sources.length === 0) toast.info("No citation source is switched on.");
      else if (result.articlesWithDoi === 0) toast.info("No published article has a registered DOI yet, so no citation counts can be retrieved.");
      else toast.success(`${result.updated} citation count(s) updated; ${result.unavailable} not available from the source.`);
    },
    onError: (error: Error) => toast.error(`Citation counts were not refreshed: ${error.message}`),
  });

  const credentialsComplete = siteId.trim() !== "" && token.trim() !== "";

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <BarChart3 className="h-5 w-5" />
          Scientific metrics and open metadata
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Citation and usage integrations are off until you switch them on. OpenAlex journal-level metrics are checked manually from this administrator page. None of these connections requires payment. Figures appear on
          the public Scientific metrics page only once a source reports them.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <section aria-label="OAI-PMH endpoint" className="rounded-md border p-4 text-sm">
          <h3 className="mb-1 font-semibold">OAI-PMH endpoint</h3>
          <p className="break-all font-mono text-xs">{OAI_BASE_URL}</p>
          <p className="mt-1 text-muted-foreground">Metadata formats: {OAI_METADATA_FORMATS.join(", ")}. Use this address when registering the journal with OpenAIRE.</p>
        </section>

        {isLoading && <p className="text-sm text-muted-foreground">Loading integration settings…</p>}
        {isError && <p role="alert" className="text-sm text-destructive">Integration settings could not be loaded.</p>}

        {openaire && (
          <section aria-label="OpenAIRE UsageCounts" className="space-y-3 rounded-md border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">OpenAIRE UsageCounts</h3>
              <Badge variant={openaire.enabled ? "default" : "outline"}>{openaire.enabled ? "Reporting on" : "Not active"}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              OpenAIRE assigns a Matomo site ID and an authentication token after the journal is registered in the
              OpenAIRE PROVIDE dashboard and usage statistics are requested there. Once switched on, each counted
              abstract view and download is also reported to OpenAIRE with the article's OAI identifier, the visitor's
              browser type and a shortened address (the last half removed). Nothing is sent before then.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="openaire-site-id">Matomo site ID</Label>
                <Input id="openaire-site-id" value={siteId} onChange={(e) => setSiteId(e.target.value)} inputMode="numeric" placeholder="Assigned by OpenAIRE" />
              </div>
              <div>
                <Label htmlFor="openaire-token">Authentication token</Label>
                <Input id="openaire-token" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="Assigned by OpenAIRE" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Button
                size="sm"
                variant="outline"
                disabled={save.isPending}
                onClick={() =>
                  save.mutate({
                    key: "openaire_usagecounts",
                    // Reporting cannot stay on without both credentials.
                    enabled: openaire.enabled && credentialsComplete,
                    config: { siteId: siteId.trim(), token: token.trim() },
                  })}
              >
                Save credentials
              </Button>
              <div className="flex items-center gap-2">
                <Switch
                  id="openaire-enabled"
                  checked={openaire.enabled}
                  disabled={save.isPending || (!openaire.enabled && !credentialsComplete)}
                  onCheckedChange={(enabled) =>
                    save.mutate({ key: "openaire_usagecounts", enabled, config: { siteId: siteId.trim(), token: token.trim() } })}
                />
                <Label htmlFor="openaire-enabled">Report usage to OpenAIRE</Label>
              </div>
            </div>
            {!credentialsComplete && (
              <p className="text-xs text-muted-foreground">Enter both credentials to enable reporting.</p>
            )}
          </section>
        )}

        <section aria-label="Citation sources" className="space-y-3 rounded-md border p-4">
          <h3 className="font-semibold">Citation sources</h3>
          {CITATION_SOURCES.map((source) => {
            const row = byKey(source.key);
            return (
              <div key={source.key} className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{source.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {source.detail}
                    {row ? ` Last changed ${formatDateTime(row.updated_at)}.` : ""}
                  </p>
                </div>
                <Switch
                  aria-label={`Use ${source.name}`}
                  checked={row?.enabled ?? false}
                  disabled={!row || save.isPending}
                  onCheckedChange={(enabled) => save.mutate({ key: source.key, enabled })}
                />
              </div>
            );
          })}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Dimensions</p>
              <p className="text-xs text-muted-foreground">Requires a subscription for data access, so it is not activated.</p>
            </div>
            <Badge variant="outline">Not activated</Badge>
          </div>
          <Button size="sm" disabled={refresh.isPending} onClick={() => refresh.mutate()}>
            {refresh.isPending ? "Checking sources…" : "Refresh citation counts"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Counts are retrieved only for articles with a registered DOI, and only when you press this button.
          </p>
        </section>
      </CardContent>
    </Card>
  );
};

export default MetricsIntegrations;
