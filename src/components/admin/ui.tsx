'use client';

import { LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import type { Result } from '@/lib/admin/result';
import { cn } from '@/lib/utils';

export const inputClass = 'h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-ink outline-none transition-colors placeholder:text-slate-500 focus:border-accent focus:ring-3 focus:ring-accent/15 aria-[invalid=true]:border-red-500';
const TONES = {
  plain: 'border-slate-300 bg-white text-ink hover:bg-slate-50',
  primary: 'border-accent bg-accent text-white hover:bg-accent-dark',
  danger: 'border-red-700 bg-red-700 text-white hover:bg-red-800',
  quiet: 'border-transparent text-slate-700 hover:bg-slate-100',
};
export const buttonClass = (tone: keyof typeof TONES = 'plain') => cn('inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-55', TONES[tone]);

export function Button({ tone = 'plain', className, pending, children, ...props }: React.ComponentProps<'button'> & { tone?: keyof typeof TONES; pending?: boolean }) {
  return <button type="button" {...props} disabled={props.disabled || pending} className={cn(buttonClass(tone), className)}>{pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}{children}</button>;
}

/** Runs a Server Action, shows its message and refreshes the page data. */
export function useAction() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const act = (action: () => Promise<Result>, onSuccess?: () => void) =>
    start(async () => {
      try {
        const result = await action();
        if (!result.ok) return void toast.error(result.message);
        if (result.message) toast.success(result.message);
        onSuccess?.();
        router.refresh();
      } catch {
        toast.error('The server could not be reached. Check your connection and try again.');
      }
    });
  return { pending, act };
}

/** Button that asks first. A refusal is shown inside the dialog, where it cannot be missed. */
export function ConfirmButton({ title, text, confirm = 'Delete', action, onSuccess, children, className, label }: { title: string; text: string; confirm?: string; action: () => Promise<Result>; onSuccess?: () => void; children: React.ReactNode; className?: string; label?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const run = () =>
    start(async () => {
      const result = await action().catch((): Result => ({ ok: false, message: 'The server could not be reached. Check your connection and try again.' }));
      if (!result.ok) return setError(result.message);
      dialog.current?.close();
      if (result.message) toast.success(result.message);
      onSuccess?.();
      router.refresh();
    });
  return (
    <>
      <button type="button" aria-label={label} title={label} onClick={() => { setError(''); dialog.current?.showModal(); }} className={className ?? buttonClass()}>{children}</button>
      <dialog ref={dialog} className="m-auto w-[min(420px,92vw)] rounded-xl bg-white p-6 text-left text-sm font-normal whitespace-normal text-body shadow-2xl backdrop:bg-black/50">
        <h2 className="text-lg">{title}</h2>
        <p className="mt-2 leading-6">{text}</p>
        {error && <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2.5 leading-6 text-red-800">{error}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <Button onClick={() => dialog.current?.close()}>{error ? 'Close' : 'Cancel'}</Button>
          {!error && <Button tone="danger" pending={pending} onClick={run}>{confirm}</Button>}
        </div>
      </dialog>
    </>
  );
}

export function Switch({ checked, onChange, label, disabled, id }: { checked: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean; id?: string }) {
  return (
    <button id={id} type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-55', checked ? 'bg-accent' : 'bg-slate-400')}>
      <span className={cn('absolute top-1 left-1 size-4 rounded-full bg-white transition-transform', checked && 'translate-x-5')} />
    </button>
  );
}

/** Switch that saves straight away, reverting if the save fails. */
export function LiveSwitch({ checked, label, action }: { checked: boolean; label: string; action: (on: boolean) => Promise<Result> }) {
  const [on, setOn] = useState(checked);
  const [seen, setSeen] = useState(checked);
  if (seen !== checked) { setSeen(checked); setOn(checked); }
  const { pending, act } = useAction();
  return <Switch checked={on} label={label} disabled={pending} onChange={(next) => { setOn(next); act(async () => { const r = await action(next); if (!r.ok) setOn(!next); return r; }); }} />;
}
