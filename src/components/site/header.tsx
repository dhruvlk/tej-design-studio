'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

type Brand = { logoText: string; logoUrl: string | null; studio: string };
type Props = Brand & { nav: { id: string; label: string; href: string }[]; cta: { label: string; href: string } };

/** Pages without a photographic hero use the blue logo on white. */
const DARK_ON_LIGHT = ['/projects', '/preview/projects'];

function Burger({ open }: { open: boolean }) {
  const bar = 'absolute left-0 h-[4px] w-7 bg-current transition-all duration-300';
  return (
    <span className="relative block h-6 w-7" aria-hidden>
      <span className={cn(bar, open ? 'top-2.5 rotate-45' : 'top-0.5')} />
      <span className={cn(bar, 'top-2.5', open && 'opacity-0')} />
      <span className={cn(bar, open ? 'top-2.5 -rotate-45' : 'top-[18px]')} />
    </span>
  );
}

function Logo({ logoText, logoUrl, studio, className }: Brand & { className?: string }) {
  return (
    <Link href="/" aria-label={`${studio}, home`} className={cn('font-display leading-none font-bold tracking-[-0.05em]', className)}>
      {logoUrl ? <Image src={logoUrl} alt="" width={200} height={56} className="h-[1.1em] w-auto object-contain" /> : logoText || studio}
    </Link>
  );
}

export function Header({ nav, cta, ...brand }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 320);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const dark = DARK_ON_LIGHT.some((p) => pathname.startsWith(p));
  const isCurrent = (href: string) => (href === '/' ? pathname === '/' : !href.includes('#') && pathname.startsWith(href));
  const close = () => setOpen(false);

  const bar = (sticky: boolean) => (
    <div className={cn('flex items-center justify-between px-[49px]', sticky ? 'h-[60px]' : 'h-[125px]')}>
      <Logo {...brand} className={cn(sticky ? 'text-[34px]' : 'text-[46px]', (sticky || dark) && 'text-accent')} />
      <div className="flex items-center gap-8">
        <nav aria-label={sticky ? 'Main, sticky' : 'Main'} inert={!open}>
          <ul className="flex items-center gap-[38px]">
            {nav.map((item, i) => (
              <li key={item.id} style={{ transitionDelay: open ? `${(nav.length - i) * 45}ms` : '0ms' }} className={cn('transition-all duration-300', open ? 'translate-x-0 opacity-100' : 'translate-x-6 opacity-0')}>
                <Link href={item.href} onClick={close} aria-current={isCurrent(item.href) ? 'page' : undefined} className={cn('link-underline py-1 font-medium', sticky ? 'text-lg' : 'text-[19px]', (sticky || dark) && 'text-ink')}>
                  {item.label}
                </Link>
              </li>
            ))}
            {cta.label && cta.href && (
              <li className={cn('transition-all duration-300', open ? 'opacity-100' : 'translate-x-6 opacity-0')}>
                <Link href={cta.href} onClick={close} className="btn btn-solid h-10! px-6! text-xs!">{cta.label}</Link>
              </li>
            )}
          </ul>
        </nav>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} className={cn('-mr-2 p-2', (sticky || dark) && 'text-accent')}>
          <Burger open={open} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop: transparent over the hero, then a slim bar that slides in */}
      <header className="absolute inset-x-0 top-0 z-40 hidden text-white lg:block">{bar(false)}</header>
      <div inert={!stuck} className={cn('fixed inset-x-0 top-0 z-50 hidden bg-[#f4f4f4] transition-transform duration-300 lg:block', stuck ? 'translate-y-0' : '-translate-y-full')}>
        {bar(true)}
      </div>

      {/* Mobile and tablet: white bar with centred logo */}
      <header className="sticky top-0 z-50 bg-white lg:hidden">
        <div className="relative flex h-[70px] items-center justify-center">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Close menu' : 'Open menu'} className="absolute left-4 p-3 text-ink">
            <span className="block scale-75"><Burger open={open} /></span>
          </button>
          <Logo {...brand} className="text-[36px] text-accent" />
        </div>
        <nav id="mobile-nav" aria-label="Mobile" inert={!open} className={cn('absolute inset-x-0 top-full grid bg-white transition-[grid-template-rows] duration-300', open ? 'grid-rows-[1fr] shadow-lg' : 'grid-rows-[0fr]')}>
          <div className="overflow-hidden">
            <ul className="max-h-[calc(100dvh-70px)] overflow-y-auto border-t border-line px-6 py-3">
              {nav.map((item) => (
                <li key={item.id} className="border-b border-line last:border-0">
                  <Link href={item.href} onClick={close} aria-current={isCurrent(item.href) ? 'page' : undefined} className="block py-3.5 text-lg font-medium text-ink aria-[current]:text-accent">{item.label}</Link>
                </li>
              ))}
              {cta.label && cta.href && (
                <li className="py-4"><Link href={cta.href} onClick={close} className="btn btn-solid w-full">{cta.label}</Link></li>
              )}
            </ul>
          </div>
        </nav>
      </header>
    </>
  );
}
