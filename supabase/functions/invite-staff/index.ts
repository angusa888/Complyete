import { validEmail } from "../_shared/reminders.ts";

// Admins invite staff from the Team page. This runs in Supabase so the service role key
// never leaves it. Supabase Auth sends the email with supabase/templates/invite.html,
// through Resend in production (config.toml) and to Mailpit when running locally.

type Env = (key: string) => string | undefined;
type StaffRow = { id: string; auth_user_id: string | null; email: string | null; display_name: string };
type Input =
  | { resend: true; staffId: string }
  | { resend: false; email: string; name: string; isAdmin: boolean; staffId?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAFF_FIELDS = "id,auth_user_id,email,display_name";

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export function parseInviteInput(body: unknown): Input | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const staffId = typeof b.staff_id === "string" && UUID.test(b.staff_id) ? b.staff_id : undefined;
  if (b.staff_id !== undefined && !staffId) return null;
  if (b.resend === true) return staffId ? { resend: true, staffId } : null;
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
  const name = typeof b.display_name === "string" ? b.display_name.trim() : "";
  if (!validEmail(email) || email.length > 254) return null;
  if (!name || name.length > 100 || /[\u0000-\u001f]/.test(name)) return null;
  return { resend: false, email, name, isAdmin: b.is_admin === true, staffId };
}

export function createInviteHandler(env: Env, fetcher: typeof fetch = fetch) {
  return async (request: Request): Promise<Response> => {
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    const url = env("SUPABASE_URL")?.replace(/\/$/, ""), key = env("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return json({ error: "Invites aren't set up on the server yet." }, 503);
    const authorization = request.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Sign in again to continue." }, 401);

    const service = (path: string, init: RequestInit = {}) => fetcher(`${url}${path}`, {
      ...init,
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...init.headers },
    });
    const staffRows = async (query: string): Promise<StaffRow[]> => {
      const response = await service(`/rest/v1/staff?select=${STAFF_FIELDS}&${query}`);
      if (!response.ok) throw new Error("staff lookup failed");
      return await response.json() as StaffRow[];
    };

    try {
      // Only an active admin can invite.
      const me = await fetcher(`${url}/auth/v1/user`, { headers: { apikey: env("SUPABASE_ANON_KEY") ?? key, Authorization: authorization } });
      const user = me.ok ? await me.json() as { id?: unknown } : null;
      if (typeof user?.id !== "string" || !UUID.test(user.id)) return json({ error: "Sign in again to continue." }, 401);
      const [caller] = await staffRows(`auth_user_id=eq.${user.id}&is_active=is.true&is_admin=is.true`);
      if (!caller) return json({ error: "Only admins can invite staff." }, 403);

      const input = parseInviteInput(await request.json().catch(() => null));
      if (!input) return json({ error: "Enter a name and a valid email address." }, 400);

      // Work out who the invite is for, and refuse anything that would clash with an existing account.
      const target = input.staffId ? (await staffRows(`id=eq.${input.staffId}`))[0] : undefined;
      if (input.staffId && !target) return json({ error: "That staff member no longer exists." }, 404);
      let email: string, name: string;
      if (input.resend) {
        if (!target?.auth_user_id || !target.email) return json({ error: "They haven't been invited yet." }, 409);
        email = target.email.toLowerCase();
        name = target.display_name;
      } else {
        if (target?.auth_user_id) return json({ error: "They've already been invited. Use Resend invite instead." }, 409);
        const everyone = await staffRows("order=id");
        if (everyone.some((row) => row.email?.toLowerCase() === input.email)) return json({ error: "Someone on the team already uses that email." }, 409);
        email = input.email;
        name = input.name;
      }

      // Auth creates the account (or reuses one that never accepted) and emails the invite.
      const invited = await service("/auth/v1/invite", { method: "POST", body: JSON.stringify({ email, data: { display_name: name } }) });
      const result = await invited.json().catch(() => ({})) as Record<string, unknown>;
      if (!invited.ok) {
        const code = result.error_code ?? result.code;
        if (code === "email_exists") {
          return json({ error: input.resend
            ? "They've already set up their account. If they forgot their password, they can use \"Forgot your password?\" on the sign-in page."
            : "That email already has an account." }, 409);
        }
        if (code === "over_email_send_rate_limit") return json({ error: "Supabase has sent as many emails as it's allowed to this hour. Try again later." }, 429);
        return json({ error: "The invite email couldn't be sent. Check the email settings or try again in a minute." }, 502);
      }
      const authId = typeof result.id === "string" ? result.id : "";
      if (!UUID.test(authId)) return json({ error: "Supabase returned an unexpected answer. Try again in a minute." }, 502);

      if (input.resend) {
        if (authId !== target?.auth_user_id) return json({ error: "Their sign-in account doesn't match this staff row." }, 409);
      } else {
        // Link the account to a staff row: the imported one they picked, or a new one.
        if ((await staffRows(`auth_user_id=eq.${authId}`)).length) return json({ error: "That sign-in account is already linked to someone else." }, 409);
        const row = { auth_user_id: authId, email, display_name: name, is_active: true, is_admin: input.isAdmin };
        const saved = target
          ? await service(`/rest/v1/staff?id=eq.${target.id}&auth_user_id=is.null`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(row) })
          : await service("/rest/v1/staff", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(row) });
        const written = saved.ok ? await saved.json() as unknown[] : [];
        if (!written.length) {
          // No staff row points at this account, so remove it. The emailed link stops working with it.
          await service(`/auth/v1/admin/users/${authId}`, { method: "DELETE" });
          return json({ error: "The invite couldn't be saved. Try again." }, 500);
        }
      }

      return json({ email });
    } catch {
      // Never echo keys, SQL responses or staff details to logs or errors.
      return json({ error: "The invite failed. Try again in a minute." }, 500);
    }
  };
}

const deno = (globalThis as typeof globalThis & { Deno?: { env: { get: Env }; serve: (handler: (request: Request) => Promise<Response>) => void } }).Deno;
if (deno) deno.serve(createInviteHandler((key) => deno.env.get(key)));
