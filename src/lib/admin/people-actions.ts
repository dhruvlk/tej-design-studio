'use server';

import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { fieldErrors } from '@/lib/admin/fields';
import { check, run, type Result } from '@/lib/admin/result';
import { ActionError, ADMIN_ROLES, authorise, SUPER_ROLES } from '@/lib/auth';
import { SITE_URL, SUPABASE_KEY, SUPABASE_URL } from '@/lib/env';
import { createSessionClient } from '@/lib/supabase/server';

const uuid = z.uuid();
const role = z.enum(['super_admin', 'admin', 'editor']);
const password = z.string().min(10, 'Use at least 10 characters.').max(72, 'Use 72 characters or fewer.');

export type FormState = { message?: string; tone?: 'error' | 'success' };

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z.object({ email: z.string().trim().pipe(z.email()), password: z.string().min(1).max(200) }).safeParse({ email: form.get('email'), password: form.get('password') });
  if (!parsed.success) return { tone: 'error', message: 'Enter your email address and password.' };
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    return { tone: 'error', message: error.code === 'email_not_confirmed' ? 'Please confirm your email address first, using the link we sent you.' : error.status === 429 ? 'Too many attempts. Please wait a few minutes.' : 'That email and password do not match.' };
  }
  const { data: profile } = await supabase.from('profiles').select('is_active').eq('id', data.user.id).maybeSingle();
  if (!profile?.is_active) {
    await supabase.auth.signOut();
    return { tone: 'error', message: 'This account has not been activated. Ask a super admin to switch it on.' };
  }
  const next = String(form.get('next') ?? '');
  redirect(/^\/admin(\/[\w/-]*)?$/.test(next) ? next : '/admin');
}

export async function signOut() {
  await (await createSessionClient()).auth.signOut({ scope: 'local' });
  redirect('/admin/login');
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = z.string().trim().pipe(z.email()).safeParse(form.get('email'));
  if (!email.success) return { tone: 'error', message: 'Enter a valid email address.' };
  const { error } = await (await createSessionClient()).auth.resetPasswordForEmail(email.data, { redirectTo: `${SITE_URL}/admin/auth/callback?next=/admin/account` });
  if (error) console.error('Password reset failed:', error.message);
  // Same answer either way, so the form never reveals which addresses have accounts.
  return { tone: 'success', message: 'If that address has an account, a reset link is on its way.' };
}

export async function changePassword(value: string, repeat: string): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise();
    const parsed = password.safeParse(value);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
    if (value !== repeat) return { ok: false, message: 'The two passwords do not match.' };
    const { error } = await supabase.auth.updateUser({ password: parsed.data });
    if (error) return { ok: false, message: error.code === 'same_password' ? 'Choose a password you have not used before.' : error.message };
    return { ok: true, message: 'Password changed.' };
  });
}

export async function addUser(input: { full_name: string; email: string; password: string; role: string }): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise(SUPER_ROLES);
    const parsed = z.object({ full_name: z.string().trim().min(1, 'Enter a name.').max(120), email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')), password, role }).safeParse(input);
    if (!parsed.success) return { ok: false, message: 'Please check the highlighted fields.', errors: fieldErrors(parsed.error) };
    const u = parsed.data;
    // A separate client, so creating the account does not replace the current session.
    const fresh = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await fresh.auth.signUp({ email: u.email, password: u.password, options: { data: { full_name: u.full_name }, emailRedirectTo: `${SITE_URL}/admin/login` } });
    if (error) return { ok: false, message: error.status === 429 ? 'Supabase is limiting sign-up emails. Try again in an hour, or add the user in the Supabase dashboard.' : error.message };
    if (!data.user?.identities?.length) throw new ActionError('That email address already has an account.');
    const { data: rows, error: failed } = await supabase.from('profiles').update({ role: u.role, full_name: u.full_name, is_active: true }).eq('id', data.user.id).select('id');
    check(failed);
    if (!rows?.length) throw new ActionError('The account was created but could not be activated. Refresh the list and activate it there.');
    revalidatePath('/admin/users');
    return { ok: true, message: data.session ? 'User added.' : 'User added. They need to click the confirmation email before signing in.' };
  });
}

export async function updateUser(id: string, patch: { role?: string; is_active?: boolean }): Promise<Result> {
  return run(async () => {
    const { supabase, profile } = await authorise(SUPER_ROLES);
    if (id === profile.id) throw new ActionError('You cannot change your own role or access.');
    const parsed = z.object({ role: role.optional(), is_active: z.boolean().optional() }).parse(patch);
    check((await supabase.from('profiles').update(parsed).eq('id', uuid.parse(id))).error);
    revalidatePath('/admin/users');
    return { ok: true, message: 'User updated.' };
  });
}

const enquiryStatus = z.enum(['new', 'contacted', 'in_progress', 'completed', 'archived']);

export async function setEnquiryStatus(id: string, status: string): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise(ADMIN_ROLES);
    check((await supabase.from('enquiries').update({ status: enquiryStatus.parse(status) }).eq('id', uuid.parse(id))).error);
    revalidatePath('/admin', 'layout');
    return { ok: true, message: 'Status updated.' };
  });
}

export async function addNote(enquiryId: string, note: string): Promise<Result> {
  return run(async () => {
    const { supabase, profile } = await authorise(ADMIN_ROLES);
    const text = z.string().trim().min(1, 'Write a note first.').max(4000).safeParse(note);
    if (!text.success) return { ok: false, message: text.error.issues[0].message };
    check((await supabase.from('enquiry_notes').insert({ enquiry_id: uuid.parse(enquiryId), author_id: profile.id, author_name: profile.full_name || profile.email, note: text.data })).error);
    revalidatePath(`/admin/enquiries/${enquiryId}`);
    return { ok: true, message: 'Note added.' };
  });
}

export async function deleteEnquiry(id: string): Promise<Result> {
  return run(async () => {
    const { supabase } = await authorise(ADMIN_ROLES);
    check((await supabase.from('enquiries').delete().eq('id', uuid.parse(id))).error);
    revalidatePath('/admin', 'layout');
    return { ok: true, message: 'Enquiry deleted.' };
  });
}
