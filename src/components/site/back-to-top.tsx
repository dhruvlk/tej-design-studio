'use client';

import { ChevronUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(scrollY > 700);
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);
  return (
    <button type="button" aria-label="Back to top" inert={!show} onClick={() => scrollTo({ top: 0 })} className={cn('fixed right-5 bottom-5 z-40 flex size-10 items-center justify-center bg-accent text-white transition-all duration-300 hover:bg-accent-dark lg:right-9 lg:bottom-9', show ? 'opacity-100' : 'translate-y-3 opacity-0')}>
      <ChevronUp className="size-5" />
    </button>
  );
}
