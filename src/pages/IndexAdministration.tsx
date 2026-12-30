import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import IndexManager from "@/components/IndexManager";
import MetricsIntegrations from "@/components/MetricsIntegrations";
import ManualIndexMetrics from "@/components/ManualIndexMetrics";

export default function IndexAdministration() {
  const access = useQuery({
    queryKey: ["index-administrator-access"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) return false;
      const { data: admin, error: roleError } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
      if (roleError) throw roleError;
      return admin === true;
    },
    staleTime: 0,
  });
  return <div className="container mx-auto max-w-5xl px-4 py-12"><h1 className="mb-6 font-academic text-4xl font-semibold">Index administration</h1>
    {access.isLoading ? <p>Checking administrator access…</p> : access.isError ? <p role="alert">Administrator access could not be verified. Please reload and try again.</p> : access.data ? <><IndexManager /><ManualIndexMetrics /><MetricsIntegrations /></> : <div><p className="mb-4">Sign in with an administrator account to manage journal indexes.</p><Link className="text-primary underline" to="/auth">Sign in</Link></div>}
    <Link to="/admin-panel" className="text-primary underline">Back to Admin Panel</Link>
  </div>;
}
