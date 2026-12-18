'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { Button, inputClass } from '@/components/admin/ui';
import { requestReset, signIn, type FormState } from '@/lib/admin/people-actions';

export function AuthForm({ mode, next = '', notice }: { mode: 'login' | 'reset'; next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === 'login' ? signIn : requestReset, notice ? { tone: 'error', message: notice } : {});
  return (
    <form action={action} className="space-y-5 text-sm">
      {state.message && <p role={state.tone === 'error' ? 'alert' : 'status'} className={`rounded-md px-4 py-3 leading-6 ${state.tone === 'error' ? 'bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-900'}`}>{state.message}</p>}
      <input type="hidden" name="next" value={next} />
      <div><label htmlFor="email" className="mb-1.5 block font-medium text-ink">Email</label><input id="email" name="email" type="email" autoComplete="username" required className={`${inputClass} h-12`} /></div>
      {mode === 'login' && <div><div className="mb-1.5 flex justify-between"><label htmlFor="password" className="font-medium text-ink">Password</label><Link href="/admin/forgot-password" className="text-accent hover:underline">Forgot password?</Link></div><input id="password" name="password" type="password" autoComplete="current-password" required className={`${inputClass} h-12`} /></div>}
      <Button type="submit" tone="primary" pending={pending} className="h-12 w-full">{mode === 'login' ? 'Sign in' : 'Send reset link'}</Button>
    </form>
  );
}
