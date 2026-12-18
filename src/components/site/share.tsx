'use client';

import { Link2 } from 'lucide-react';
import { useState } from 'react';
import { SocialIcon } from '@/components/site/icons';

export function Share({ url, title, image }: { url: string; title: string; image?: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const links = [
    { name: 'facebook' as const, label: 'Share on Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: 'linkedin' as const, label: 'Share on LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { name: 'pinterest' as const, label: 'Save to Pinterest', href: `https://pinterest.com/pin/create/button/?url=${u}&description=${encodeURIComponent(title)}${image ? `&media=${encodeURIComponent(image)}` : ''}` },
  ];
  const button = 'flex size-7 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-ink';
  return (
    <div className="flex items-center gap-2.5">
      {links.map((l) => <a key={l.name} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={l.label} className={button}><SocialIcon name={l.name} className="size-3.5" /></a>)}
      <button type="button" aria-label="Copy link" className={button} onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } catch {
          window.prompt('Copy this link', url);
        }
      }}><Link2 className="size-3.5" /></button>
      <span role="status" className="text-sm">{copied && 'Link copied'}</span>
    </div>
  );
}
