import { Shell } from '@/components/admin/shell';
import { ADMIN_ROLES, can, requireProfile, ROLE_LABELS } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireProfile();
  const supabase = await createSessionClient();
  const [settings, enquiries] = await Promise.all([
    supabase.from('site_settings').select('logo_text').maybeSingle(),
    can(profile, ADMIN_ROLES) ? supabase.from('enquiries').select('id', { count: 'exact', head: true }).eq('status', 'new') : null,
  ]);
  return <Shell brand={settings.data?.logo_text || 'TEJ'} name={profile.full_name || profile.email} role={profile.role} roleLabel={ROLE_LABELS[profile.role]} newEnquiries={enquiries?.count ?? 0}>{children}</Shell>;
}
