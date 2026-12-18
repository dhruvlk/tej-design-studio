import type { Metadata } from 'next';
import { Toaster } from 'sonner';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s | TEJ Admin' }, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <>{children}<Toaster position="top-right" richColors closeButton /></>;
}
