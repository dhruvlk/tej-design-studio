import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BackToTop } from '@/components/site/back-to-top';
import { Footer } from '@/components/site/footer';
import { Header } from '@/components/site/header';
import { Motion } from '@/components/site/motion';
import { getNavigation, getSettings } from '@/lib/data';

/** Pages are cached and refreshed as soon as something is saved in the admin panel. */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { applicationName: s.studio_name, icons: { icon: s.favicon_url || '/icon.svg' } };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, nav] = await Promise.all([getSettings(), getNavigation()]);
  return (
    <>
      <a href="#main" className="sr-only z-[60] bg-accent px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <Header nav={nav} logoText={settings.logo_text} logoUrl={settings.logo_url} studio={settings.studio_name} cta={{ label: settings.header_cta_label, href: settings.header_cta_href }} />
      <main id="main" className="overflow-x-clip">{children}</main>
      <Footer settings={settings} nav={nav} />
      <BackToTop />
      <Suspense fallback={null}><Motion /></Suspense>
    </>
  );
}
