import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, CheckCircle, CircleDashed, ClipboardCheck, HelpCircle, XCircle } from "lucide-react";
import {
  buildReadinessItems,
  CRITERIA_REVIEWED_ON,
  CRITERIA_SOURCES,
  type Indexer,
  type ReadinessStatus,
} from "@/data/indexingReadiness";

const STATUS: Record<ReadinessStatus, { label: string; variant: "destructive" | "default" | "secondary" | "outline"; icon: JSX.Element }> = {
  conflict: { label: "Conflict with AI-led model", variant: "destructive", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
  gap: { label: "Not met", variant: "default", icon: <XCircle className="h-3.5 w-3.5" /> },
  partial: { label: "Partly met", variant: "secondary", icon: <CircleDashed className="h-3.5 w-3.5" /> },
  unverified: { label: "Not verified", variant: "outline", icon: <HelpCircle className="h-3.5 w-3.5" /> },
  met: { label: "Met", variant: "outline", icon: <CheckCircle className="h-3.5 w-3.5" /> },
};
const ORDER: ReadinessStatus[] = ["conflict", "gap", "partial", "unverified", "met"];
const FILTERS: Array<"All" | Indexer> = ["All", "DOAJ", "Scopus", "Web of Science"];

const IndexingReadiness = () => {
  const [filter, setFilter] = useState<"All" | Indexer>("All");
  const items = useMemo(() => buildReadinessItems(), []);
  const visible = items
    .filter((item) => filter === "All" || item.indexers.includes(filter))
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ClipboardCheck className="h-5 w-5" />
          Indexing Readiness
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          The journal's AI-led editorial model assessed against DOAJ, Scopus and Web of Science criteria read on{" "}
          {CRITERIA_REVIEWED_ON}. Conflicts with the AI-led model are reported here and are not resolved by converting
          the journal to a conventional model. Nothing in this list is compliance evidence in itself.{" "}
          <Link to="/ai-editorial-model" className="text-primary underline">
            View the public AI-led editorial model page
          </Link>
          .
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {ORDER.map((status) => (
            <Badge key={status} variant={STATUS[status].variant} className="gap-1">
              {STATUS[status].icon}
              {STATUS[status].label}: {visible.filter((item) => item.status === status).length}
            </Badge>
          ))}
        </div>

        <Tabs value={filter} onValueChange={(value) => setFilter(value as "All" | Indexer)}>
          <TabsList className="flex h-auto flex-wrap justify-start">
            {FILTERS.map((name) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <ul className="space-y-3">
          {visible.map((item) => (
            <li key={item.id} className="rounded-lg border p-4" data-testid={`readiness-${item.id}`}>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge variant={STATUS[item.status].variant} className="gap-1">
                  {STATUS[item.status].icon}
                  {STATUS[item.status].label}
                </Badge>
                {item.indexers.map((indexer) => (
                  <Badge key={indexer} variant="outline" className="text-xs font-normal">
                    {indexer}
                  </Badge>
                ))}
              </div>
              <p className="text-sm font-medium">{item.requirement}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Finding: </span>
                {item.finding}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Next step: </span>
                {item.nextStep}
              </p>
            </li>
          ))}
        </ul>

        <div className="border-t pt-3 text-xs text-muted-foreground">
          <p className="mb-1 font-medium text-foreground">Criteria sources</p>
          <ul className="space-y-0.5">
            {CRITERIA_SOURCES.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default IndexingReadiness;
