'use server';

import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { z } from 'zod';
import { publicDb } from '@/lib/supabase/public';

export type EnquiryState = { status: 'idle' | 'error' | 'success'; message?: string; errors?: Record<string, string>; values?: Record<string, string> };

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().max(200).pipe(z.email('Please enter a valid email address.')),
  phone: z.string().trim().max(40).regex(/^[+()\d\s.-]*$/, 'Please use digits, spaces and + only.'),
  project_type: z.string().trim().max(80),
  budget_range: z.string().trim().max(80),
  message: z.string().trim().min(10, 'Please tell us a little more (at least 10 characters).').max(5000),
});

export async function submitEnquiry(_: EnquiryState, form: FormData): Promise<EnquiryState> {
  const values = Object.fromEntries(Object.keys(schema.shape).map((k) => [k, String(form.get(k) ?? '')]));
  if (form.get('website')) return { status: 'success' };

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { status: 'error', message: 'Please check the highlighted fields.', errors, values };
  }

  // Only a hash is kept, for rate limiting; the address itself is never stored.
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0].trim();
  const d = parsed.data;
  const { error } = await publicDb.rpc('submit_enquiry', {
    p_name: d.name, p_email: d.email, p_phone: d.phone, p_project_type: d.project_type, p_budget_range: d.budget_range, p_message: d.message,
    p_ip_hash: ip ? createHash('sha256').update(`tej:${ip}`).digest('hex') : null,
  });
  if (error) {
    const limited = error.message.includes('rate_limited');
    if (!limited) console.error('submit_enquiry failed:', error.code, error.message);
    return { status: 'error', values, message: limited ? 'You have sent several messages recently. Please try again in an hour, or email us directly.' : 'Your message could not be sent. Please try again, or email us directly.' };
  }
  return { status: 'success' };
}
