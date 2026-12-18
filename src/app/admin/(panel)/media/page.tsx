import type { Metadata } from 'next';
import { MediaLibrary } from '@/components/admin/media-library';
import { listMedia } from '@/lib/admin/media-actions';
import { ADMIN_ROLES, can, requireProfile } from '@/lib/auth';

export const metadata: Metadata = { title: 'Media' };

export default async function MediaPage() {
  const profile = await requireProfile();
  const result = await listMedia({});
  if (!result.ok) throw new Error(result.message);
  return <MediaLibrary initial={result.data!} canDelete={can(profile, ADMIN_ROLES)} />;
}
