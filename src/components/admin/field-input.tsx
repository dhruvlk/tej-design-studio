'use client';

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import { GalleryField, type GalleryImage } from '@/components/admin/gallery-field';
import { ImageField } from '@/components/admin/media-picker';
import { Button, inputClass, Switch } from '@/components/admin/ui';
import { emptyValues, type Field, type Option, type Values } from '@/lib/admin/fields';
import { cn, move } from '@/lib/utils';

const RichText = dynamic(() => import('@/components/admin/rich-text').then((m) => m.RichText), { ssr: false, loading: () => <div className="h-75 animate-pulse rounded-md bg-slate-100" /> });

type Props = { field: Field; value: unknown; onChange: (value: unknown) => void; errors: Record<string, string>; path: string; options: Record<string, Option[]> };

export function FieldInput({ field: f, value, onChange, errors, path, options }: Props) {
  const id = `f-${path}`;
  const error = errors[path];
  const notes = cn(f.help && `${id}-help`, error && `${id}-error`) || undefined;
  const common = { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': notes, 'aria-required': f.required || undefined };
  const text = String(value ?? '');
  const choices = f.options ?? options[f.name] ?? [];

  const control = () => {
    switch (f.type) {
      case 'textarea': return <textarea {...common} value={text} maxLength={f.max} rows={Math.min(12, Math.max(3, text.split('\n').length + 1))} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, 'h-auto py-2.5 leading-6')} />;
      case 'lines': return <textarea {...common} value={(value as string[]).join('\n')} rows={5} onChange={(e) => onChange(e.target.value.split('\n'))} className={cn(inputClass, 'h-auto py-2.5 leading-6')} />;
      case 'number': return <input {...common} type="number" min={f.min ?? 0} max={f.max} value={text} onChange={(e) => onChange(e.target.value)} className={inputClass} />;
      case 'date': return <input {...common} type="date" value={text.slice(0, 10)} onChange={(e) => onChange(e.target.value || null)} className={inputClass} />;
      case 'select': return (
        <select {...common} value={text} onChange={(e) => onChange(e.target.value || null)} className={inputClass}>
          {f.source && <option value="">None</option>}
          {choices.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      case 'image': return <ImageField id={id} value={(value as string | null) || null} invalid={!!error} onChange={onChange} />;
      case 'gallery': return <GalleryField value={value as GalleryImage[]} onChange={onChange} />;
      case 'richtext': return <RichText id={id} label={f.label} value={text} onChange={onChange} />;
      case 'checks': {
        const chosen = value as string[];
        return !choices.length ? <p className="text-sm text-slate-600">Nothing to choose yet.</p> : (
          <div className="max-h-52 space-y-0.5 overflow-y-auto rounded-md border border-slate-300 p-2">
            {choices.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-start gap-2.5 rounded px-2 py-1.5 text-sm leading-5 hover:bg-slate-50">
                <input type="checkbox" checked={chosen.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...chosen, o.value] : chosen.filter((v) => v !== o.value))} className="mt-0.5 size-4 shrink-0 accent-accent" />{o.label}
              </label>
            ))}
          </div>
        );
      }
      case 'list': return <ListField field={f} value={value as Values[]} onChange={onChange} errors={errors} path={path} options={options} />;
      case 'switch': return null;
      default: return <input {...common} type={f.type === 'email' ? 'email' : 'text'} value={text} maxLength={f.max} onChange={(e) => onChange(e.target.value)} className={inputClass} />;
    }
  };

  const message = (
    <>
      {f.help && <p id={`${id}-help`} className="mt-1.5 text-xs leading-5 text-slate-600">{f.help}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs leading-5 font-medium text-red-700">{error}</p>}
    </>
  );
  if (f.type === 'switch') return <div className={cn(f.wide && 'sm:col-span-2')}><div className="flex items-center justify-between gap-4"><label htmlFor={id} className="text-sm font-medium text-ink">{f.label}</label><Switch id={id} checked={!!value} onChange={onChange} label={f.label} /></div>{message}</div>;
  const grouped = ['list', 'gallery', 'checks'].includes(f.type);
  const Wrapper = grouped ? 'fieldset' : 'div';
  const label = <>{f.label}{f.required && <span className="text-red-700" aria-hidden> *</span>}</>;
  return (
    <Wrapper className={cn('min-w-0', f.wide && 'sm:col-span-2')}>
      {grouped ? <legend className="mb-1.5 text-sm font-medium text-ink">{label}</legend> : <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>}
      {control()}
      {message}
    </Wrapper>
  );
}

function ListField({ field: f, value, onChange, errors, path, options }: Omit<Props, 'value' | 'onChange'> & { value: Values[]; onChange: (v: unknown) => void }) {
  const inner = f.fields ?? [];
  const name = f.itemLabel ?? 'item';
  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="rounded-lg border border-slate-300 bg-slate-50 p-4">
          <div className="mb-3 flex items-center">
            <p className="mr-auto text-sm font-medium text-ink capitalize">{name} {i + 1}</p>
            {([['Move up', ArrowUp, () => onChange(move(value, i, i - 1)), i === 0], ['Move down', ArrowDown, () => onChange(move(value, i, i + 1)), i === value.length - 1], ['Remove', Trash2, () => onChange(value.filter((_, n) => n !== i)), false]] as const).map(([label, Icon, run, disabled]) => (
              <button key={label} type="button" title={label} aria-label={`${label} ${name} ${i + 1}`} disabled={disabled} onClick={run} className="rounded p-2 text-slate-700 hover:bg-slate-200 disabled:opacity-30"><Icon className="size-4" /></button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {inner.map((child) => <FieldInput key={child.name} field={child} value={item[child.name]} errors={errors} options={options} path={`${path}.${i}.${child.name}`} onChange={(v) => onChange(value.map((x, n) => (n === i ? { ...x, [child.name]: v } : x)))} />)}
          </div>
        </div>
      ))}
      {value.length < (f.max ?? 20) && <Button onClick={() => onChange([...value, emptyValues(inner)])}><Plus className="size-4" />Add {name}</Button>}
    </div>
  );
}
