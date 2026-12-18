import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/admin/auth-form';
import { AuthFrame } from '@/components/admin/auth-frame';
import { getProfile } from '@/lib/auth';

export const metadata: Metadata = { title: 'Sign in' };
const NOTICES: Record<string, string> = { inactive: 'This account has not been activated. Ask a super admin to switch it on.', link: 'That link has expired or was already used. Request a new one.' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  if (await getProfile()) redirect('/admin');
  return <AuthFrame title="Sign in" text="Manage projects, articles and enquiries." image="/demo/category-1.jpg"><AuthForm mode="login" next={typeof next === 'string' ? next : ''} notice={error && NOTICES[error]} /></AuthFrame>;
}
