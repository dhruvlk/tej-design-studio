'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ENQUIRY_STATUS } from '@/components/admin/badges';
import { Button, ConfirmButton, inputClass, useAction } from '@/components/admin/ui';
import { addNote, deleteEnquiry, setEnquiryStatus } from '@/lib/admin/people-actions';
import type { EnquiryStatus } from '@/lib/types';

export function EnquiryActions({ id, name, status }: { id: string; name: string; status: EnquiryStatus }) {
  const { pending, act } = useAction();
  const router = useRouter();
  return (
    <div className="space-y-4">
      <div><label htmlFor="status" className="mb-1.5 block font-medium text-ink">Status</label>
        <select id="status" value={status} disabled={pending} onChange={(e) => { const next = e.target.value; act(() => setEnquiryStatus(id, next)); }} className={inputClass}>{Object.entries(ENQUIRY_STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      </div>
      <ConfirmButton title={`Delete the enquiry from ${name}?`} text="The message and its notes will be removed for good. To keep a record, archive it instead." action={() => deleteEnquiry(id)} onSuccess={() => router.replace('/admin/enquiries')} className="inline-flex items-center gap-2 text-red-700 hover:underline"><Trash2 className="size-4" />Delete enquiry</ConfirmButton>
    </div>
  );
}

export function NoteForm({ id }: { id: string }) {
  const [note, setNote] = useState('');
  const { pending, act } = useAction();
  return (
    <form onSubmit={(e) => { e.preventDefault(); act(() => addNote(id, note), () => setNote('')); }}>
      <label htmlFor="note" className="sr-only">New note</label>
      <textarea id="note" rows={3} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Call summary, next step or reminder" className={`${inputClass} h-auto py-2.5 leading-6`} />
      <Button type="submit" tone="primary" pending={pending} disabled={!note.trim()} className="mt-3">Add note</Button>
    </form>
  );
}
