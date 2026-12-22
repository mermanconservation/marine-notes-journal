CREATE TABLE public.article_usage_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  article_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('abstract_view', 'fulltext_view', 'pdf_download')),
  visitor_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX article_usage_events_dedupe_idx ON public.article_usage_events (article_id, event_type, visitor_hash, created_at DESC);
GRANT ALL ON public.article_usage_events TO service_role;
ALTER TABLE public.article_usage_events ENABLE ROW LEVEL SECURITY;

-- Counts an event once per visitor, article and event type within 30 seconds.
CREATE FUNCTION public.record_article_usage(_article_id text, _event_type text, _visitor_hash text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(_article_id || '|' || _event_type || '|' || _visitor_hash));
  IF EXISTS (
    SELECT 1 FROM public.article_usage_events
    WHERE article_id = _article_id AND event_type = _event_type AND visitor_hash = _visitor_hash
      AND created_at > now() - interval '30 seconds'
  ) THEN
    RETURN false;
  END IF;
  INSERT INTO public.article_usage_events (article_id, event_type, visitor_hash)
  VALUES (_article_id, _event_type, _visitor_hash);
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.record_article_usage(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_article_usage(text, text, text) TO service_role;

-- Public totals only; individual events stay private.
CREATE FUNCTION public.article_usage_totals()
RETURNS TABLE (article_id text, event_type text, total bigint, first_recorded timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.article_id, e.event_type, count(*)::bigint, min(e.created_at)
  FROM public.article_usage_events e
  GROUP BY e.article_id, e.event_type
$$;
REVOKE ALL ON FUNCTION public.article_usage_totals() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.article_usage_totals() TO anon, authenticated, service_role;

CREATE TABLE public.article_citation_counts (
  article_id text NOT NULL,
  source text NOT NULL CHECK (source IN ('openalex', 'opencitations')),
  doi text NOT NULL,
  citation_count integer NOT NULL CHECK (citation_count >= 0),
  checked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (article_id, source)
);
GRANT SELECT ON public.article_citation_counts TO anon, authenticated;
GRANT ALL ON public.article_citation_counts TO service_role;
ALTER TABLE public.article_citation_counts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Citation counts are publicly readable" ON public.article_citation_counts
  FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.metrics_integrations (
  key text PRIMARY KEY CHECK (key IN ('openaire_usagecounts', 'openalex', 'opencitations')),
  enabled boolean NOT NULL DEFAULT false,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT, INSERT, UPDATE ON public.metrics_integrations TO authenticated;
GRANT ALL ON public.metrics_integrations TO service_role;
ALTER TABLE public.metrics_integrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view metrics integrations" ON public.metrics_integrations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins can add metrics integrations" ON public.metrics_integrations
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins can update metrics integrations" ON public.metrics_integrations
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

INSERT INTO public.metrics_integrations (key) VALUES ('openaire_usagecounts'), ('openalex'), ('opencitations');