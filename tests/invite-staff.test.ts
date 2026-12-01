import { describe, expect, it } from "vitest";
import { createInviteHandler, parseInviteInput } from "../supabase/functions/invite-staff/index";

const ADMIN_AUTH = "10000000-0000-4000-8000-000000000001";
const PENDING_AUTH = "10000000-0000-4000-8000-000000000009";
const NEW_AUTH = "10000000-0000-4000-8000-00000000000a";
const IMPORTED = "20000000-0000-4000-8000-000000000002";
const PENDING = "20000000-0000-4000-8000-000000000003";
type Row = { id: string; auth_user_id: string | null; email: string | null; display_name: string; is_active: boolean; is_admin: boolean };

function setup(options: { callerIsAdmin?: boolean; invite?: { status: number; body: Record<string, unknown> }; saveFails?: boolean } = {}) {
  const staff: Row[] = [
    { id: "20000000-0000-4000-8000-000000000001", auth_user_id: ADMIN_AUTH, email: "Paul@Example.com", display_name: "Paul", is_active: true, is_admin: options.callerIsAdmin ?? true },
    { id: IMPORTED, auth_user_id: null, email: null, display_name: "Chris", is_active: false, is_admin: false },
    { id: PENDING, auth_user_id: PENDING_AUTH, email: "cyndi@example.com", display_name: "Cyndi", is_active: true, is_admin: false },
  ];
  const calls: { method: string; path: string; body?: Record<string, unknown> }[] = [];
  const env = (key: string) => ({ SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "service", SUPABASE_ANON_KEY: "anon" } as Record<string, string>)[key];
  const fetcher = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path: url.pathname + url.search, body });
    if (url.pathname === "/auth/v1/user") return Response.json({ id: ADMIN_AUTH });
    if (url.pathname === "/rest/v1/staff" && method === "GET") {
      const params = url.searchParams;
      let rows = staff;
      const auth = params.get("auth_user_id"), id = params.get("id");
      if (auth) rows = rows.filter((row) => row.auth_user_id === auth.replace("eq.", ""));
      if (id) rows = rows.filter((row) => row.id === id.replace("eq.", ""));
      if (params.get("is_admin")) rows = rows.filter((row) => row.is_admin && row.is_active);
      return Response.json(rows);
    }
    if (url.pathname === "/auth/v1/invite") {
      const reply = options.invite ?? { status: 200, body: { id: body.email === "cyndi@example.com" ? PENDING_AUTH : NEW_AUTH } };
      return Response.json(reply.body, { status: reply.status });
    }
    if (url.pathname === "/rest/v1/staff" && (method === "POST" || method === "PATCH")) {
      return options.saveFails ? Response.json([], { status: 200 }) : Response.json([{ id: "new" }], { status: 201 });
    }
    if (url.pathname.startsWith("/auth/v1/admin/users/")) return new Response(null, { status: 200 });
    return new Response("unexpected", { status: 500 });
  }) as typeof fetch;
  const send = (payload: unknown, auth = "Bearer user-jwt") =>
    createInviteHandler(env, fetcher)(new Request("https://edge.example/invite-staff", { method: "POST", headers: { Authorization: auth }, body: JSON.stringify(payload) }));
  return { send, calls };
}

describe("invite-staff input", () => {
  it("normalizes a new invite and rejects bad input", () => {
    expect(parseInviteInput({ email: " Cyndi@Example.com ", display_name: " Cyndi ", is_admin: true })).toEqual({ resend: false, email: "cyndi@example.com", name: "Cyndi", isAdmin: true, staffId: undefined });
    expect(parseInviteInput({ email: "not-an-email", display_name: "X" })).toBeNull();
    expect(parseInviteInput({ email: "a@b.co", display_name: "" })).toBeNull();
    expect(parseInviteInput({ email: "a@b.co", display_name: "X", staff_id: "1; drop" })).toBeNull();
    expect(parseInviteInput({ resend: true })).toBeNull();
    expect(parseInviteInput({ resend: true, staff_id: PENDING })).toEqual({ resend: true, staffId: PENDING });
  });
});

describe("invite-staff handler", () => {
  it("needs a signed-in active admin", async () => {
    expect((await setup().send({ email: "new@example.com", display_name: "New" }, "")).status).toBe(401);
    expect((await setup({ callerIsAdmin: false }).send({ email: "new@example.com", display_name: "New" })).status).toBe(403);
  });

  it("invites someone new: Auth sends the email and a new active staff row points at the account", async () => {
    const { send, calls } = setup();
    const response = await send({ email: "New@Example.com", display_name: "New Person", is_admin: false });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ email: "new@example.com" });
    expect(calls.find((c) => c.path === "/auth/v1/invite")?.body).toEqual({ email: "new@example.com", data: { display_name: "New Person" } });
    expect(calls.find((c) => c.method === "POST" && c.path === "/rest/v1/staff")?.body).toEqual({ auth_user_id: NEW_AUTH, email: "new@example.com", display_name: "New Person", is_active: true, is_admin: false });
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
  });

  it("links an imported name instead of adding a second row", async () => {
    const { send, calls } = setup();
    expect((await send({ email: "chris@example.com", display_name: "Chris", staff_id: IMPORTED, is_admin: true })).status).toBe(200);
    const patch = calls.find((c) => c.method === "PATCH");
    expect(patch?.path).toContain(`id=eq.${IMPORTED}&auth_user_id=is.null`);
    expect(patch?.body).toMatchObject({ auth_user_id: NEW_AUTH, is_admin: true, is_active: true });
    expect(calls.some((c) => c.method === "POST" && c.path === "/rest/v1/staff")).toBe(false);
  });

  it("refuses an email someone on the team already uses, ignoring case, before emailing anyone", async () => {
    const { send, calls } = setup();
    expect((await send({ email: "paul@example.com", display_name: "Paul again" })).status).toBe(409);
    expect(calls.some((c) => c.path === "/auth/v1/invite")).toBe(false);
  });

  it("refuses a new invite for a row that already has an account", async () => {
    const { send, calls } = setup();
    expect((await send({ email: "other@example.com", display_name: "Cyndi", staff_id: PENDING })).status).toBe(409);
    expect(calls.some((c) => c.path === "/auth/v1/invite")).toBe(false);
  });

  it("reports an existing account without touching staff", async () => {
    const { send, calls } = setup({ invite: { status: 422, body: { error_code: "email_exists" } } });
    const response = await send({ email: "someone@example.com", display_name: "Someone" });
    expect(response.status).toBe(409);
    expect(calls.some((c) => c.path.startsWith("/rest/v1/staff") && c.method !== "GET")).toBe(false);
  });

  it("says when Supabase's hourly email limit is used up", async () => {
    const response = await setup({ invite: { status: 429, body: { error_code: "over_email_send_rate_limit" } } }).send({ email: "someone@example.com", display_name: "Someone" });
    expect(response.status).toBe(429);
  });

  it("says the email couldn't be sent when Auth fails for another reason", async () => {
    const response = await setup({ invite: { status: 500, body: { msg: "Error sending invite email" } } }).send({ email: "someone@example.com", display_name: "Someone" });
    expect(response.status).toBe(502);
  });

  it("removes the new account when the staff row can't be saved", async () => {
    const { send, calls } = setup({ saveFails: true });
    expect((await send({ email: "new@example.com", display_name: "New" })).status).toBe(500);
    expect(calls.some((c) => c.method === "DELETE" && c.path === `/auth/v1/admin/users/${NEW_AUTH}`)).toBe(true);
  });

  it("resends to someone who hasn't accepted, without writing staff", async () => {
    const { send, calls } = setup();
    const response = await send({ resend: true, staff_id: PENDING });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ email: "cyndi@example.com" });
    expect(calls.find((c) => c.path === "/auth/v1/invite")?.body).toEqual({ email: "cyndi@example.com", data: { display_name: "Cyndi" } });
    expect(calls.some((c) => c.method !== "GET" && c.path.startsWith("/rest/v1/staff"))).toBe(false);
  });

  it("won't resend to someone who was never invited", async () => {
    const { send, calls } = setup();
    expect((await send({ resend: true, staff_id: IMPORTED })).status).toBe(409);
    expect(calls.some((c) => c.path === "/auth/v1/invite")).toBe(false);
  });

  it("tells the admin when they've already set up their account", async () => {
    const response = await setup({ invite: { status: 422, body: { error_code: "email_exists" } } }).send({ resend: true, staff_id: PENDING });
    expect(response.status).toBe(409);
    expect((await response.json()).error).toContain("Forgot your password?");
  });
});
