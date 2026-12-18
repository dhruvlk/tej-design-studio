'use client';

import { ArrowDown, ArrowUp, GripVertical, ImageOff, Pencil, Trash2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { DemoBadge, StatusBadge } from '@/components/admin/badges';
import { Button, ConfirmButton, LiveSwitch, useAction } from '@/components/admin/ui';
import { deleteResource, reorder, setFlag } from '@/lib/admin/actions';
import type { Column, Resource, Values } from '@/lib/admin/fields';
import type { PublishStatus } from '@/lib/types';
import { cn, formatDate, move } from '@/lib/utils';

export type Row = Values & { id: string };
const icon = 'inline-flex rounded p-2 text-slate-700 transition-colors hover:bg-slate-200 disabled:opacity-30';

export function ResourceTable({ resource: r, rows, canDelete, canReorder }: { resource: Resource; rows: Row[]; canDelete: boolean; canReorder: boolean }) {
  const [list, setList] = useState(rows);
  const [source, setSource] = useState(rows);
  const [dragged, setDragged] = useState<number | null>(null);
  if (source !== rows) { setSource(rows); setList(rows); }
  const { pending, act } = useAction();
  const moved = list.some((x, i) => x.id !== rows[i]?.id);

  const cell = (row: Row, c: Column) => {
    const value = row[c.name];
    const name = String(row[r.titleField]);
    switch (c.type) {
      case 'status': return <div className="flex items-center gap-3"><LiveSwitch label={`Publish ${name}`} checked={value === 'published'} action={(on) => setFlag(r.key, row.id, 'status', on)} /><StatusBadge status={value as PublishStatus} /></div>;
      case 'active': return <LiveSwitch label={`Show ${name} on the website`} checked={!!value} action={(on) => setFlag(r.key, row.id, 'is_active', on)} />;
      case 'featured': return <LiveSwitch label={`Feature ${name}`} checked={!!value} action={(on) => setFlag(r.key, row.id, 'is_featured', on)} />;
      case 'date': return <span className="whitespace-nowrap">{formatDate(value as string | null, 'short') || '–'}</span>;
      case 'relation': return String((value as Values | null)?.[c.from ?? 'name'] ?? '–');
      default: return <span className="line-clamp-2 max-w-72">{String(value ?? '') || '–'}</span>;
    }
  };

  return (
    <div>
      {moved && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-accent/30 bg-accent/8 px-4 py-2.5 text-sm text-ink">
          <span className="mr-auto">The new order is not saved yet.</span>
          <Button onClick={() => setList(rows)}>Reset</Button>
          <Button tone="primary" pending={pending} onClick={() => act(() => reorder(r.key, list.map((x) => x.id)))}>Save order</Button>
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table className="block w-full text-left text-sm md:table">
          <thead className="hidden border-b border-slate-200 bg-slate-50 text-xs text-slate-600 md:table-header-group">
            <tr>{canReorder && <th className="w-24 px-4 py-3 font-medium">Order</th>}<th className="px-4 py-3 font-medium">{r.singular[0].toUpperCase() + r.singular.slice(1)}</th>{r.columns.map((c) => <th key={c.name} className="px-4 py-3 font-medium">{c.label}</th>)}<th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr>
          </thead>
          <tbody className="block divide-y divide-slate-200 md:table-row-group">
            {list.map((row, i) => {
              const name = String(row[r.titleField]);
              const image = r.imageField ? (row[r.imageField] as string | null) : null;
              return (
                <tr key={row.id} draggable={canReorder && dragged === i} onDragOver={(e) => { if (dragged === null) return; e.preventDefault(); if (dragged !== i) { setList(move(list, dragged, i)); setDragged(i); } }} onDragEnd={() => setDragged(null)} onDrop={(e) => e.preventDefault()}
                  className={cn('grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 p-4 hover:bg-slate-50 md:table-row md:p-0', dragged === i && 'bg-accent/8')}>
                  {canReorder && (
                    <td className="order-last col-span-2 md:px-2 md:py-3">
                      <span className="flex items-center">
                        <span onMouseDown={() => setDragged(i)} onMouseUp={() => setDragged(null)} title="Drag to reorder" className="hidden cursor-grab p-1 text-slate-500 md:block"><GripVertical className="size-4" /></span>
                        <button type="button" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => setList(move(list, i, i - 1))} className={cn(icon, 'md:p-1.5')}><ArrowUp className="size-4" /></button>
                        <button type="button" aria-label={`Move ${name} down`} disabled={i === list.length - 1} onClick={() => setList(move(list, i, i + 1))} className={cn(icon, 'md:p-1.5')}><ArrowDown className="size-4" /></button>
                      </span>
                    </td>
                  )}
                  <td className="min-w-0 md:px-4 md:py-3">
                    <div className="flex items-center gap-3">
                      {r.imageField && <span className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100 text-slate-500">{image ? <Image src={image} alt="" fill sizes="48px" draggable={false} className="object-cover" /> : <ImageOff className="size-4" />}</span>}
                      <span className="min-w-0"><Link href={`/admin/${r.key}/${row.id}`} className="block font-medium text-ink hover:text-accent">{name}</Link>{!!row.is_demo && <DemoBadge />}</span>
                    </div>
                  </td>
                  {r.columns.map((c) => <td key={c.name} className="col-span-2 flex items-center justify-between gap-4 md:table-cell md:px-4 md:py-3"><span className="text-xs text-slate-600 md:hidden">{c.label}</span>{cell(row, c)}</td>)}
                  <td className="col-start-2 row-start-1 text-right whitespace-nowrap md:px-3 md:py-3">
                    <Link href={`/admin/${r.key}/${row.id}`} aria-label={`Edit ${name}`} title="Edit" className={icon}><Pencil className="size-4" /></Link>
                    {canDelete && <ConfirmButton label={`Delete ${name}`} title={`Delete “${name}”?`} text="It will be removed from the website for good. This cannot be undone." action={() => deleteResource(r.key, row.id)} className={cn(icon, 'text-red-700!')}><Trash2 className="size-4" /></ConfirmButton>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
