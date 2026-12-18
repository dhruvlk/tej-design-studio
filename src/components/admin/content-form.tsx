'use client';

import { ExternalLink, Eye, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { FieldInput } from '@/components/admin/field-input';
import { StatusBadge } from '@/components/admin/badges';
import { Button, buttonClass, ConfirmButton } from '@/components/admin/ui';
import { deleteResource, savePage, saveResource, saveSettings } from '@/lib/admin/actions';
import type { Option, Section, Values } from '@/lib/admin/fields';
import type { PageSlug } from '@/lib/admin/page-fields';
import { cn, slugify } from '@/lib/utils';

export type Target =
  | { kind: 'resource'; key: string; id: string | null; singular: string; status?: 'draft' | 'published'; canDelete?: boolean }
  | { kind: 'page'; slug: PageSlug }
  | { kind: 'settings' };

type Props = { sections: Section[]; initial: Values; options?: Record<string, Option[]>; target: Target; viewHref?: string; previewHref?: string };

export function ContentForm({ sections, initial, options = {}, target, viewHref, previewHref }: Props) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [slugEdited, setSlugEdited] = useState(target.kind !== 'resource' || !!target.id);
  const [pending, start] = useTransition();
  const slugField = sections.flatMap((s) => s.fields).find((f) => f.type === 'slug');
  const status = target.kind === 'resource' ? target.status : undefined;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (name: string, value: unknown) => {
    setDirty(true);
    if (name === slugField?.name) setSlugEdited(true);
    setValues((v) => ({ ...v, [name]: value, ...(slugField && !slugEdited && name === slugField.from ? { [slugField.name]: slugify(String(value)) } : {}) }));
  };

  const submit = (next?: 'draft' | 'published') =>
    start(async () => {
      try {
        const result = target.kind === 'resource' ? await saveResource(target.key, target.id, values, next) : target.kind === 'page' ? await savePage(target.slug, values) : await saveSettings(values);
        if (!result.ok) {
          setErrors(result.errors ?? {});
          toast.error(result.message);
          const first = Object.keys(result.errors ?? {})[0];
          if (first) requestAnimationFrame(() => document.getElementById(`f-${first}`)?.focus());
          return;
        }
        setErrors({});
        setDirty(false);
        toast.success(result.message ?? 'Saved.');
        if (target.kind === 'resource' && !target.id) router.replace(`/admin/${target.key}/${(result.data as { id: string }).id}`);
        else router.refresh();
      } catch {
        toast.error('The server could not be reached. Your changes are still on this page.');
      }
    });

  const render = (list: Section[]) =>
    list.map((s) => (
      <section key={s.title} className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base">{s.title}</h2>
        {s.description && <p className="mt-1 text-sm leading-6 text-slate-600">{s.description}</p>}
        <div className={cn('mt-5 grid gap-5', !s.aside && 'sm:grid-cols-2')}>
          {s.fields.map((f) => <FieldInput key={f.name} field={f} value={values[f.name]} errors={errors} options={options} path={f.name} onChange={(v) => set(f.name, v)} />)}
        </div>
      </section>
    ));

  const aside = sections.filter((s) => s.aside);
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); if (!pending) submit(status); }}>
      <div className={cn('grid items-start gap-6', aside.length > 0 && 'xl:grid-cols-[minmax(0,1fr)_340px]')}>
        <div className="min-w-0 space-y-6">{render(sections.filter((s) => !s.aside))}</div>
        {aside.length > 0 && <div className="min-w-0 space-y-6">{render(aside)}</div>}
      </div>
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-2.5 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        {status && <StatusBadge status={status} />}
        <p className="mr-auto text-sm text-slate-600" role="status">{pending ? 'Saving…' : dirty ? 'Unsaved changes' : ''}</p>
        {target.kind === 'resource' && target.id && target.canDelete && (
          <ConfirmButton label={`Delete ${target.singular}`} title={`Delete this ${target.singular}?`} text="It will be removed from the website for good. This cannot be undone." action={() => deleteResource(target.key, target.id!)} onSuccess={() => { setDirty(false); router.replace(`/admin/${target.key}`); }} className={cn(buttonClass('quiet'), 'px-3 text-red-700!')}><Trash2 className="size-4" /></ConfirmButton>
        )}
        {previewHref && status !== 'published' && <a href={previewHref} target="_blank" className={buttonClass()}><Eye className="size-4" />Preview</a>}
        {viewHref && <a href={viewHref} target="_blank" className={buttonClass()}><ExternalLink className="size-4" />View</a>}
        {status ? (
          status === 'published'
            ? <><Button disabled={pending} onClick={() => submit('draft')}>Unpublish</Button><Button type="submit" tone="primary" pending={pending}>Update</Button></>
            : <><Button type="submit" disabled={pending}>Save draft</Button><Button tone="primary" pending={pending} onClick={() => submit('published')}>Publish</Button></>
        ) : <Button type="submit" tone="primary" pending={pending}>Save</Button>}
      </div>
    </form>
  );
}
