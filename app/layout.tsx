import "./globals.css";
import { headers } from "next/headers";
import { CsrfProvider } from "@/components/action-form";

export const metadata = {
  title: "Complyete | ESE workspace",
  description: "Staff project workspace",
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = (await headers()).get("x-csrf-token") ?? "";
  return (
    <html lang="en">
      <body>
        <CsrfProvider token={token}>{children}</CsrfProvider>
      </body>
    </html>
  );
}
