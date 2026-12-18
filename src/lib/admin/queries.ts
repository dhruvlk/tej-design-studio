import 'server-only';
import type { Option, Section } from '@/lib/admin/fields';
import { createSessionClient } from '@/lib/supabase/server';

/** Choices for every select and checklist that is filled from a table. */
export async function loadOptions(sections: Section[], excludeId?: string): Promise<Record<string, Option[]>> {
  const supabase = await createSessionClient();
  const entries = await Promise.all(sections.flatMap((s) => s.fields).flatMap((f) => {
    if (!f.source) return [];
    const { table, label } = f.source;
    return [supabase.from(table).select(`id,${label}`).order(label).limit(500).then(({ data, error }) => {
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as unknown as Record<string, string>[];
      return [f.name, rows.filter((x) => x.id !== excludeId).map((x) => ({ value: x.id, label: x[label] }))] as const;
    })];
  }));
  return Object.fromEntries(entries);
}
