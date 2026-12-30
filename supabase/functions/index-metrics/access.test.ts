import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { callerIsAdmin, type AdminAccessClient } from "./access.ts";

function fakeClient(userId: string | null, role: boolean | null) {
  let roleCalls = 0;
  const client: AdminAccessClient = {
    auth: { getUser: () => Promise.resolve({ data: { user: userId ? { id: userId } : null }, error: null }) },
    rpc: () => {
      roleCalls += 1;
      return Promise.resolve({ data: role, error: null });
    },
  };
  return { client, roleCalls: () => roleCalls };
}

Deno.test("signed-out callers cannot trigger an OpenAlex check", async () => {
  const fake = fakeClient(null, null);
  assertEquals(await callerIsAdmin(fake.client), false);
  assertEquals(fake.roleCalls(), 0);
});

Deno.test("a signed-in non-administrator cannot trigger an OpenAlex check", async () => {
  const fake = fakeClient("user-1", false);
  assertEquals(await callerIsAdmin(fake.client), false);
  assertEquals(fake.roleCalls(), 1);
});

Deno.test("an administrator can trigger a manual OpenAlex check", async () => {
  const fake = fakeClient("admin-1", true);
  assertEquals(await callerIsAdmin(fake.client), true);
  assertEquals(fake.roleCalls(), 1);
});
