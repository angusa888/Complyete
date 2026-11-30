import { cookies } from "next/headers";
import { timingSafeEqual } from "crypto";

export async function assertCsrf(formData: FormData) {
    const sent = String(formData.get("csrf_token") ?? "");
    const stored = (await cookies()).get("csrf_token")?.value ?? "";
    const a = Buffer.from(sent);
    const b = Buffer.from(stored);

    if(!stored || a.length !== b.length || !timingSafeEqual(a,b)) {
        throw new Error("Invalid CSRF token");
    }
}