'use client';

import { useEffect } from 'react';
import { Button } from '@/components/admin/ui';

export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
      <h1 className="text-xl">This page could not be loaded</h1>
      <p className="mx-auto mt-2 mb-6 max-w-md text-slate-600">The database may be unreachable. Your saved content is not affected.{error.digest && ` Reference: ${error.digest}`}</p>
      <Button tone="primary" onClick={reset}>Try again</Button>
    </div>
  );
}
