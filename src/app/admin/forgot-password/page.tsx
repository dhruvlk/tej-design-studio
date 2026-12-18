import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '@/components/admin/auth-form';
import { AuthFrame } from '@/components/admin/auth-frame';

export const metadata: Metadata = { title: 'Reset password' };

export default function ForgotPasswordPage() {
  return <AuthFrame title="Reset password" text="We will email you a link to choose a new one." image="/demo/category-1.jpg"><AuthForm mode="reset" /><Link href="/admin/login" className="mt-6 inline-block text-sm text-accent hover:underline">Back to sign in</Link></AuthFrame>;
}
