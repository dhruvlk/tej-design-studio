import type { Metadata } from 'next';
import { PageHead } from '@/components/admin/page-bits';
import { AddUser, UserControls } from '@/components/admin/user-tools';
import { requireProfile, SUPER_ROLES } from '@/lib/auth';
import { createSessionClient } from '@/lib/supabase/server';
import type { Profile } from '@/lib/types';

export const metadata: Metadata = { title: 'Users' };
const ROLE_NOTES = [['Editor', 'Writes and publishes projects, posts, services, testimonials and team, and uploads images.'], ['Admin', 'Also deletes content and manages enquiries, pages, navigation and settings.'], ['Super Admin', 'Also manages users and sees the activity log.']];

export default async function UsersPage() {
  const me = await requireProfile(SUPER_ROLES);
  const { data, error } = await (await createSessionClient()).from('profiles').select('*').order('created_at').returns<Profile[]>();
  if (error) throw new Error(error.message);
  return (
    <div className="pb-10">
      <PageHead title="Users" text="People who can sign in to this panel."><AddUser /></PageHead>
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {data.map((u) => <li key={u.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4"><span className="mr-auto min-w-0"><span className="block font-medium text-ink">{u.full_name || u.email}</span><span className="block truncate text-slate-600">{u.email}</span></span><UserControls id={u.id} name={u.full_name || u.email} role={u.role} active={u.is_active} self={u.id === me.id} /></li>)}
      </ul>
      <dl className="mt-8 grid gap-6 md:grid-cols-3">{ROLE_NOTES.map(([k, v]) => <div key={k}><dt className="font-medium text-ink">{k}</dt><dd className="leading-6 text-slate-600">{v}</dd></div>)}</dl>
    </div>
  );
}
