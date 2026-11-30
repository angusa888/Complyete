import '@fontsource-variable/inter';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';

export const metadata = { title: 'Complyete | ESE workspace', description: 'Staff project workspace' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}<Toaster position="bottom-right" theme="light" /></body></html>;
}
