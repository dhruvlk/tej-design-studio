import { ArrowRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { ItemIcon } from '@/components/site/icons';
import type { IconItem } from '@/lib/types';
import { cn } from '@/lib/utils';

export function ButtonLink({ href, label, variant = 'outline', className }: { href?: string; label?: string; variant?: 'solid' | 'outline' | 'ghost' | 'white'; className?: string }) {
  if (!href || !label) return null;
  const styles = { solid: 'btn-solid', outline: 'btn-outline', ghost: 'btn-ghost', white: 'btn-white' };
  return (
    <Link href={href} className={cn('btn', styles[variant], className)}>
      {label}
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  );
}

/** Full-bleed photograph with a blue or dark wash that drifts as you scroll. */
export function ParallaxBand({ image, tint, children, className, id }: { image?: string; tint: 'blue' | 'dark'; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn('relative isolate overflow-hidden text-white', tint === 'blue' ? 'bg-accent' : 'bg-[#2b2b2b]', className)}>
      {image && (
        <div data-parallax className="absolute inset-x-0 -inset-y-[14%] -z-10">
          <Image src={image} alt="" fill sizes="100vw" className="object-cover grayscale" />
          <div className={cn('absolute inset-0', tint === 'blue' ? 'bg-accent/90' : 'bg-[#1c1c1c]/85')} />
        </div>
      )}
      {children}
    </section>
  );
}

/** Inner-page hero: monochrome photograph with an oversized white title. */
export function PageHero({ title, image, children, tall }: { title: string; image?: string; children?: React.ReactNode; tall?: boolean }) {
  return (
    <section className={cn('relative isolate flex items-center overflow-hidden bg-[#2b2b2b]', tall ? 'h-[340px] lg:h-[485px]' : 'h-[260px] lg:h-[350px]')}>
      {image && (
        <div data-parallax className="absolute inset-x-0 -inset-y-[12%] -z-10">
          <Image src={image} alt="" fill priority sizes="100vw" className="object-cover grayscale" />
          <div className="absolute inset-0 bg-black/45" />
        </div>
      )}
      <div className="wrap flex flex-wrap items-center justify-between gap-4">
        <h1 data-hero className="display text-white">{title}</h1>
        {children}
      </div>
    </section>
  );
}

export function IconList({ items }: { items: IconItem[] }) {
  return (
    <ul className="space-y-10">
      {items.map((item) => (
        <li key={item.title} data-reveal className="flex gap-6">
          <ItemIcon name={item.icon} className="size-[62px] shrink-0 text-accent" />
          <div>
            <h3 className="text-xl leading-7 tracking-[-0.2px]">{item.title}</h3>
            <p className="mt-2 text-sm leading-[25px]">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CtaBand({ c }: { c: Partial<Record<'cta_heading' | 'cta_text' | 'cta_button_label' | 'cta_button_href' | 'cta_image', string>> }) {
  if (!c.cta_heading) return null;
  return (
    <ParallaxBand image={c.cta_image} tint="blue" className="py-[76px]">
      <div data-reveal className="wrap flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
        <div className="max-w-[640px]">
          <h2 className="heading text-white">{c.cta_heading}</h2>
          <p className="mt-2 font-medium">{c.cta_text}</p>
        </div>
        <ButtonLink href={c.cta_button_href} label={c.cta_button_label} variant="white" />
      </div>
    </ParallaxBand>
  );
}
