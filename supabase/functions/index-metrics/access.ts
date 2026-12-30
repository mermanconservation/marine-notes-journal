export interface AdminAccessClient {
  auth: {
    getUser: () => Promise<{ data: { user: { id: string } | null }; error: unknown }>;
  };
  rpc: (name: string, args: { _user_id: string; _role: "admin" }) => PromiseLike<{ data: unknown; error: unknown }>;
}

export async function callerIsAdmin(client: AdminAccessClient): Promise<boolean> {
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return false;
  const { data: isAdmin, error: roleError } = await client.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
  return !roleError && isAdmin === true;
}
