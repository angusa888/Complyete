import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseEnv } from "@/lib/env";
import type { Database } from "@/lib/database.types";

function buildCsp(nonce:string, supabaseUrl?: string) {
  const isDev = process.env.NODE_ENV === "development";
  const sb = supabaseUrl ?? "";
  const sbWs = sb.replace(/^http/, "ws");

  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ?" 'unsafe-eval'": ""}`,
    // Inline styles stay allowed: sonner (toasts) and Radix (dialog scroll lock) add <style> tags
    // that can't carry the nonce. Scripts keep the nonce, which is where the CSP protects us.
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' blob: data: ${sb}`.trim(),
    `font-src 'self' data:`,
    `connect-src 'self' ${sb} ${sbWs}`.trim(),
    `media-src 'self'`,
    `worker-src 'self' blob:`,
    `manifest-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    isDev ? "": `upgrade-insecure-requests`,
  ]
  .filter(Boolean)
  .join("; ");
}
export async function proxy(request: NextRequest) {
  const env = getPublicSupabaseEnv();
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce, env?.url);
  const existing = request.cookies.get("csrf_token")?.value;
  const csrf = existing ?? crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  requestHeaders.set("x-csrf-token", csrf)

  const next = () => NextResponse.next({request: {headers: requestHeaders} });
  const finalize = (res: NextResponse) => {
    res.headers.set("Content-Security-Policy", csp);
    res.headers.set("Cache-Control", "private, no-store");
    if (!existing)  {
      res.cookies.set("csrf-token", csrf, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
    }
    return res;
  };

  let response = next();
  if(!env) return finalize(response);

  const supabase = createServerClient<Database>(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        for (const {name, value } of cookiesToSet) request.cookies.set(name, value);
        requestHeaders.set("cookie", request.headers.get("cookie") ?? "");
        response = next();
        for (const {name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  try {
    const {error} = await supabase.auth.getUser();
    if(error?.code === "refresh_token_not_found") {
      await supabase.auth.signOut({scope:"local"});
    }
  } catch {

  }
  return finalize(response);

 
}

export const config = {
  matcher : ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

