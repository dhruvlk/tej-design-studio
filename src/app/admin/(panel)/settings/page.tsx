import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentForm } from '@/components/admin/content-form';
import { PageHead } from '@/components/admin/page-bits';
import { allFields, fromRow } from '@/lib/admin/fields';
import { SETTINGS_SECTIONS } from '@/lib/admin/page-fields';
import { ADMIN_ROLES, requireProfile } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';
import type { SiteSettings } from '@/lib/types';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  await requireProfile(ADMIN_ROLES);
  const { data, error } = await (await createSessionClient()).from('site_settings').select('*').maybeSingle<SiteSettings>();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  return (
    <>
      <PageHead title="Settings" text="Details used across the whole website." />
      <ContentForm key={data.updated_at} sections={SETTINGS_SECTIONS} initial={fromRow(allFields({ sections: SETTINGS_SECTIONS }), data)} target={{ kind: 'settings' }} viewHref="/" />
    </>
  );
}
