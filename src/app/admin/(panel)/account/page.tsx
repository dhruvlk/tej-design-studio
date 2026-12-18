import type { Metadata } from 'next';
import { PageHead } from '@/components/admin/page-bits';
import { PasswordForm } from '@/components/admin/user-tools';
import { requireProfile, ROLE_LABELS } from '@/lib/auth';

export const metadata: Metadata = { title: 'Your account' };

export default async function AccountPage() {
  const me = await requireProfile();
  return (
    <div className="pb-10">
      <PageHead title="Your account" text={`${me.email}, ${ROLE_LABELS[me.role]}`} />
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"><h2 className="mb-4 text-base">Change password</h2><PasswordForm /></section>
    </div>
  );
}
