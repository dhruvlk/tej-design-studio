'use client';

import { CheckCircle2, LoaderCircle } from 'lucide-react';
import { useActionState, useEffect, useRef } from 'react';
import { submitEnquiry, type EnquiryState } from '@/app/(site)/contact/actions';
import { cn } from '@/lib/utils';

type Props = { projectTypes: string[]; budgets: string[]; success: string };

export function ContactForm({ projectTypes, budgets, success }: Props) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, { status: 'idle' });
  const status = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== 'idle') status.current?.focus();
  }, [state]);

  if (state.status === 'success') {
    return (
      <div ref={status} tabIndex={-1} role="status" className="flex min-h-[320px] flex-col items-center justify-center border-2 border-accent p-10 text-center outline-none">
        <CheckCircle2 className="size-14 text-accent" strokeWidth={1.2} aria-hidden />
        <p className="mt-5 max-w-[420px] text-lg text-ink">{success}</p>
      </div>
    );
  }

  const field = (name: string) => {
    const error = state.errors?.[name];
    return { id: name, name, defaultValue: state.values?.[name] ?? '', 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${name}-error` : undefined };
  };
  const wrap = (name: string, label: string, control: React.ReactNode, wide?: boolean) => (
    <div className={cn(wide && 'sm:col-span-2')}>
      <label htmlFor={name} className="mb-1 block text-sm text-ink">{label}</label>
      {control}
      {state.errors?.[name] && <p id={`${name}-error`} className="pt-1 text-sm leading-5 text-red-700">{state.errors[name]}</p>}
    </div>
  );
  const select = (name: string, options: string[]) => (
    <select key={state.values?.[name]} {...field(name)} className="field h-12">
      <option value="">Please choose</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );

  return (
    <form action={action} noValidate className="grid gap-x-[30px] gap-y-5 sm:grid-cols-2">
      {state.message && <div ref={status} tabIndex={-1} role="alert" className="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-sm text-red-800 outline-none sm:col-span-2">{state.message}</div>}
      {wrap('name', 'Name *', <input {...field('name')} autoComplete="name" maxLength={120} className="field h-12" />)}
      {wrap('email', 'Email *', <input {...field('email')} type="email" autoComplete="email" maxLength={200} className="field h-12" />)}
      {wrap('phone', 'Phone', <input {...field('phone')} type="tel" autoComplete="tel" maxLength={40} className="field h-12" />, true)}
      {wrap('project_type', 'Project type', select('project_type', projectTypes))}
      {wrap('budget_range', 'Budget range', select('budget_range', budgets))}
      {wrap('message', 'Message *', <textarea {...field('message')} rows={8} maxLength={5000} className="field py-3" />, true)}
      {/* Honeypot: people never see it, bots fill it in */}
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="sm:col-span-2 sm:text-right">
        <button type="submit" disabled={pending} className="btn btn-outline disabled:opacity-60">{pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}{pending ? 'Sending' : 'Send message'}</button>
      </div>
    </form>
  );
}
