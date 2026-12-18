import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createSessionClient } from '@/lib/supabase/server';
import type { Profile, Role } from '@/lib/types';

export const ADMIN_ROLES: Role[] = ['super_admin', 'admin'];
export const SUPER_ROLES: Role[] = ['super_admin'];
export const ROLE_LABELS: Record<Role, string> = { super_admin: 'Super Admin', admin: 'Admin', editor: 'Editor' };

/** The active profile behind the current session, verified with Supabase Auth, or null. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).maybeSingle<Profile>();
  return profile?.is_active ? profile : null;
});

export const can = (profile: Profile, roles?: Role[]) => !roles || roles.includes(profile.role);

/** Page guard. */
export async function requireProfile(roles?: Role[]) {
  const profile = await getProfile();
  if (!profile) redirect('/admin/login?error=inactive');
  if (!can(profile, roles)) redirect('/admin?denied=1');
  return profile;
}

/** Server Action guard: returns a client bound to the user, or throws a message that is safe to show. */
export async function authorise(roles?: Role[]) {
  const profile = await getProfile();
  if (!profile) throw new ActionError('Your session has ended. Please sign in again.');
  if (!can(profile, roles)) throw new ActionError('Your role does not allow this action.');
  return { profile, supabase: await createSessionClient() };
}

export class ActionError extends Error {}
