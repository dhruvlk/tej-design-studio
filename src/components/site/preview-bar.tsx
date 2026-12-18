import Link from 'next/link';
import type { PublishStatus } from '@/lib/types';

export function PreviewBar({ status, editHref }: { status: PublishStatus; editHref: string }) {
  return (
    <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-full bg-ink px-6 py-2.5 text-sm whitespace-nowrap text-white shadow-xl">
      <span>Preview · {status === 'draft' ? 'Draft' : 'Published'}</span>
      <Link href={editHref} className="font-bold underline underline-offset-4">Back to editor</Link>
    </div>
  );
}
