import { cn } from '@/lib/utils';
import type { EnquiryStatus, PublishStatus } from '@/lib/types';

export const ENQUIRY_STATUS: Record<EnquiryStatus, string> = { new: 'New', contacted: 'Contacted', in_progress: 'In Progress', completed: 'Completed', archived: 'Archived' };
const TONE: Record<string, string> = {
  published: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25', completed: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25',
  draft: 'bg-amber-50 text-amber-900 ring-amber-600/30', contacted: 'bg-amber-50 text-amber-900 ring-amber-600/30',
  new: 'bg-blue-50 text-blue-800 ring-blue-600/25', in_progress: 'bg-violet-50 text-violet-800 ring-violet-600/25', archived: 'bg-slate-100 text-slate-700 ring-slate-500/25',
};
const pill = 'inline-flex items-center rounded-full px-2.5 text-xs leading-6 font-medium whitespace-nowrap ring-1 ring-inset';

export function StatusBadge({ status }: { status: PublishStatus | EnquiryStatus }) {
  const label = status === 'published' ? 'Published' : status === 'draft' ? 'Draft' : ENQUIRY_STATUS[status];
  return <span className={cn(pill, TONE[status])}>{label}</span>;
}
export const DemoBadge = () => <span title="Sample content from the starter data" className={cn(pill, 'bg-slate-100 text-slate-600 ring-slate-400/30')}>Sample</span>;
