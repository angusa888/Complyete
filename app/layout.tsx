import '@fontsource-variable/inter';
import './globals.css';
import { headers } from 'next/headers';
import { CsrfProvider } from '@/components/action-form';
import { Toaster } from '@/components/ui/sonner';

export const metadata = { title: 'Complyete | ESE workspace', description: 'Staff project workspace' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const token = (await headers()).get('x-csrf-token') ?? '';
  return (
    <html lang="en">
      <body>
        <CsrfProvider token={token}>{children}</CsrfProvider>
        <Toaster position="bottom-right" theme="light" />
      </body>
    </html>
  );
}
