import { headers } from "next/headers";

export async function CsrfToken() {
    const token = (await headers()).get("x-csrf-token") ?? "";
    return <input type="hidden" name="csrf_token" value={token} readOnly />;
}