import Link from 'next/link';
import { Empty } from '@/components/admin/page-bits';

export default function PanelNotFound() {
  return <Empty title="Not found" text="This item may have been deleted."><Link href="/admin" className="text-accent underline underline-offset-4">Back to the dashboard</Link></Empty>;
}
