DROP POLICY "Admins can view metrics integrations" ON public.metrics_integrations;
DROP POLICY "Admins can add metrics integrations" ON public.metrics_integrations;
DROP POLICY "Admins can update metrics integrations" ON public.metrics_integrations;
CREATE POLICY "Admins can view metrics integrations" ON public.metrics_integrations
  FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can add metrics integrations" ON public.metrics_integrations
  FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can update metrics integrations" ON public.metrics_integrations
  FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));