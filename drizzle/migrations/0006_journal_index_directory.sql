CREATE TABLE public.journal_indexes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
 name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
 description text NOT NULL DEFAULT '' CHECK(length(description)<=2000),
 profile_url text NOT NULL CHECK(profile_url ~ '^https://[^[:space:]]+$'),
 logo_url text NOT NULL DEFAULT '' CHECK(logo_url='' OR logo_url ~ '^https://[^[:space:]]+$'),
 status text NOT NULL CHECK(status IN ('registered','indexed')),
 metric_label text NOT NULL DEFAULT '' CHECK(length(metric_label)<=120),
 metric_value numeric CHECK(metric_value >= 0),
 metric_source_url text NOT NULL DEFAULT '' CHECK(metric_source_url='' OR metric_source_url ~ '^https://[^[:space:]]+$'),
 metric_checked_on date,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK(metric_value IS NULL OR (length(trim(metric_label))>0 AND metric_source_url<>'' AND metric_checked_on IS NOT NULL))
);
GRANT SELECT ON public.journal_indexes TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.journal_indexes TO authenticated;
GRANT ALL ON public.journal_indexes TO service_role;
ALTER TABLE public.journal_indexes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public index directory" ON public.journal_indexes FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY "Administrators manage index directory" ON public.journal_indexes FOR ALL TO authenticated USING(public.has_role(auth.uid(),'admin')) WITH CHECK(public.has_role(auth.uid(),'admin'));
CREATE TRIGGER journal_indexes_updated_at BEFORE UPDATE ON public.journal_indexes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.journal_indexes(slug,name,description,profile_url,logo_url,status) VALUES ('openalex','OpenAlex','Marine Notes Journal is indexed in OpenAlex, a global open catalogue of scholarly publications, researchers and research institutions.','https://openalex.org/S7407165104','https://raw.githubusercontent.com/ourresearch/openalex-website/master/public/OpenAlex-logo-3.png','indexed');