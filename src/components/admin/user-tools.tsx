'use client';

import { UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Button, inputClass, LiveSwitch, useAction } from '@/components/admin/ui';
import { addUser, changePassword, updateUser } from '@/lib/admin/people-actions';
import type { Role } from '@/lib/types';

const ROLES: { value: Role; label: string }[] = [{ value: 'editor', label: 'Editor' }, { value: 'admin', label: 'Admin' }, { value: 'super_admin', label: 'Super Admin' }];
const BLANK = { full_name: '', email: '', password: '', role: 'editor' };

export function AddUser() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(BLANK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const submit = () => start(async () => {
    const result = await addUser(values).catch(() => ({ ok: false as const, message: 'The server could not be reached. Try again.', errors: undefined }));
    if (!result.ok) { setErrors(result.errors ?? {}); return void toast.error(result.message); }
    toast.success(result.message);
    setValues(BLANK); setErrors({}); setOpen(false);
    router.refresh();
  });
  if (!open) return <Button tone="primary" onClick={() => setOpen(true)}><UserPlus className="size-4" />Add user</Button>;
  const fields = [['full_name', 'Name', 'text', 'off'], ['email', 'Email', 'email', 'off'], ['password', 'Temporary password', 'password', 'new-password']] as const;
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} className="w-full rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-base">Add user</h2>
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map(([name, label, type, complete]) => (
          <div key={name}>
            <label htmlFor={`u-${name}`} className="mb-1.5 block font-medium text-ink">{label}</label>
            <input id={`u-${name}`} type={type} autoComplete={complete} value={values[name]} aria-invalid={errors[name] ? true : undefined} aria-describedby={errors[name] ? `u-${name}-e` : undefined} onChange={(e) => setValues({ ...values, [name]: e.target.value })} className={inputClass} />
            {errors[name] && <p id={`u-${name}-e`} className="mt-1 text-xs font-medium text-red-700">{errors[name]}</p>}
          </div>
        ))}
        <div><label htmlFor="u-role" className="mb-1.5 block font-medium text-ink">Role</label><select id="u-role" value={values.role} onChange={(e) => setValues({ ...values, role: e.target.value })} className={inputClass}>{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select></div>
      </div>
      <p className="mt-4 text-slate-600">Supabase sends a confirmation email. Share the temporary password privately and ask them to change it on their account page.</p>
      <div className="mt-5 flex gap-2.5"><Button type="submit" tone="primary" pending={pending}>Add user</Button><Button onClick={() => setOpen(false)}>Cancel</Button></div>
    </form>
  );
}

export function UserControls({ id, name, role, active, self }: { id: string; name: string; role: Role; active: boolean; self: boolean }) {
  const { pending, act } = useAction();
  if (self) return <span className="text-slate-600">{ROLES.find((r) => r.value === role)?.label} (you)</span>;
  return (
    <div className="flex items-center gap-4">
      <select aria-label={`Role of ${name}`} value={role} disabled={pending} onChange={(e) => { const next = e.target.value; act(() => updateUser(id, { role: next })); }} className={`${inputClass} w-36`}>{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select>
      <span className="flex items-center gap-2"><LiveSwitch label={`Allow ${name} to sign in`} checked={active} action={(on) => updateUser(id, { is_active: on })} /><span className="w-14 text-xs text-slate-600">{active ? 'Active' : 'Inactive'}</span></span>
    </div>
  );
}

export function PasswordForm() {
  const [value, setValue] = useState('');
  const [repeat, setRepeat] = useState('');
  const { pending, act } = useAction();
  return (
    <form onSubmit={(e) => { e.preventDefault(); act(() => changePassword(value, repeat), () => { setValue(''); setRepeat(''); }); }} className="max-w-md space-y-4">
      <div><label htmlFor="new-password" className="mb-1.5 block font-medium text-ink">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={10} maxLength={72} required value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} /><p className="mt-1 text-xs text-slate-600">At least 10 characters.</p></div>
      <div><label htmlFor="repeat-password" className="mb-1.5 block font-medium text-ink">Repeat password</label><input id="repeat-password" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} className={inputClass} /></div>
      <Button type="submit" tone="primary" pending={pending}>Change password</Button>
    </form>
  );
}
