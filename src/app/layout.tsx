import type { Metadata, Viewport } from 'next';
import { Montserrat, Ubuntu } from 'next/font/google';
import { SITE_URL } from '@/lib/env';
import './globals.css';

const montserrat = Montserrat({ subsets: ['latin', 'latin-ext'], variable: '--font-montserrat', display: 'swap' });
const ubuntu = Ubuntu({ subsets: ['latin', 'latin-ext'], weight: ['400', '500', '700'], variable: '--font-ubuntu', display: 'swap' });

export const metadata: Metadata = { metadataBase: new URL(SITE_URL), icons: { icon: '/icon.svg' } };
export const viewport: Viewport = { themeColor: '#ffffff' };

const motionFlag = `if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${montserrat.variable} ${ubuntu.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionFlag }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
