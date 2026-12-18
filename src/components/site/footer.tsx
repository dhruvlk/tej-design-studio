import Link from 'next/link';
import { SocialLinks } from '@/components/site/icons';
import type { NavItem, SiteSettings } from '@/lib/types';

export function Footer({ settings: s, nav }: { settings: SiteSettings; nav: NavItem[] }) {
  const column = 'border-b border-[#3d3d3d] pb-10 text-sm leading-[27px] text-[#b1b1b1]';
  const title = 'mb-5 text-base tracking-[-0.2px] text-white!';
  const link = 'transition-colors hover:text-white';
  return (
    <footer className="bg-night pt-[88px] pb-9">
      <div className="wrap grid gap-x-[30px] gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className={column}>
          <p className="font-display text-[42px] leading-[1.04] font-bold tracking-[-0.04em] whitespace-pre-line text-white">{s.footer_tagline || s.studio_name}</p>
        </div>
        <div className={column}>
          <h2 className={title}>Address</h2>
          <address className="not-italic">{s.address}</address>
          {s.opening_hours && <p>{s.opening_hours}</p>}
        </div>
        <div className={column}>
          <h2 className={title}>Contact</h2>
          {s.email && <p>Email: <a href={`mailto:${s.email}`} className={link}>{s.email}</a></p>}
          {s.phone && <p>Phone: <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`} className={link}>{s.phone}</a></p>}
          {s.maps_url && <p><a href={s.maps_url} target="_blank" rel="noopener noreferrer" className={link}>Open in Google Maps</a></p>}
        </div>
        <div className={column}>
          <h2 className={title}>Follow Us</h2>
          {s.footer_text && <p className="mb-5">{s.footer_text}</p>}
          <SocialLinks links={s} />
        </div>
      </div>
      <div className="wrap mt-12 flex flex-col items-center gap-4 text-center text-sm text-[#b1b1b1]">
        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1">
            {nav.map((n) => <li key={n.id}><Link href={n.href} className={link}>{n.label}</Link></li>)}
          </ul>
        </nav>
        <p>{s.copyright_text.replace('{year}', String(new Date().getFullYear()))}</p>
      </div>
    </footer>
  );
}
