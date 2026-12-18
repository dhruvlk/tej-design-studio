import { Briefcase, Building2, DraftingCompass, Leaf, Lightbulb, MapPin, PencilRuler, Ruler, Sofa, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Icons an editor can choose for a feature item. */
const ITEM_ICONS: Record<string, LucideIcon> = { ruler: PencilRuler, briefcase: Briefcase, map: MapPin, compass: DraftingCompass, building: Building2, sofa: Sofa, light: Lightbulb, leaf: Leaf, measure: Ruler };

export function ItemIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ITEM_ICONS[name] ?? PencilRuler;
  return <Icon className={className} strokeWidth={1} aria-hidden />;
}

const SOCIAL = {
  facebook: <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" fill="currentColor" />,
  instagram: (
    <g fill="none" stroke="currentColor" strokeWidth="2.2">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <path d="M17.5 6.5h.01" strokeLinecap="round" />
    </g>
  ),
  linkedin: <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" fill="currentColor" />,
  pinterest: <path d="M12 2a10 10 0 0 0-3.600 19.300c-.1-.8-.2-2 0-2.900l1.200-5s-.3-.6-.3-1.500c0-1.400.8-2.500 1.800-2.500.9 0 1.300.6 1.300 1.400 0 .9-.5 2.100-.8 3.300-.2 1 .5 1.800 1.500 1.800 1.800 0 3.100-1.900 3.100-4.600 0-2.400-1.700-4.100-4.200-4.100-2.800 0-4.500 2.100-4.500 4.300 0 .9.300 1.800.7 2.300l-.2 1.400c-.1.200-.2.300-.5.1-1.200-.6-2-2.400-2-3.900 0-3.100 2.300-6 6.600-6 3.400 0 6.100 2.500 6.100 5.700 0 3.400-2.100 6.200-5.100 6.200-1 0-1.900-.5-2.300-1.100l-.6 2.400c-.2.8-.8 1.900-1.200 2.500A10 10 0 1 0 12 2z" fill="currentColor" />,
};
export type SocialName = keyof typeof SOCIAL;

export function SocialIcon({ name, className }: { name: SocialName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      {SOCIAL[name]}
    </svg>
  );
}

type Links = { facebook_url: string; instagram_url: string; pinterest_url: string; linkedin_url: string };

export function SocialLinks({ links, tone = 'light' }: { links: Links; tone?: 'light' | 'outline' }) {
  const items = (['facebook', 'instagram', 'pinterest', 'linkedin'] as const).map((name) => ({ name, href: links[`${name}_url`] })).filter((i) => i.href);
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-2.5">
      {items.map(({ name, href }) => (
        <li key={name}>
          <a href={href} target="_blank" rel="noopener noreferrer" aria-label={name[0].toUpperCase() + name.slice(1)}
            className={cn('flex items-center justify-center rounded-full transition-colors hover:border-accent hover:bg-accent hover:text-white', tone === 'light' ? 'size-7 bg-white text-night' : 'size-9 border border-[#c9c9c9] text-body')}>
            <SocialIcon name={name} className={tone === 'light' ? 'size-3.5' : 'size-4'} />
          </a>
        </li>
      ))}
    </ul>
  );
}
