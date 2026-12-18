import { z } from 'zod';
import type { Role } from '@/lib/types';

/** One description of a form drives the admin UI, its validation and the database write. */
export type Option = { value: string; label: string };
export type Field = {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'slug' | 'richtext' | 'image' | 'select' | 'switch' | 'number' | 'date' | 'lines' | 'list' | 'gallery' | 'checks' | 'email' | 'link';
  required?: boolean;
  help?: string;
  max?: number;
  min?: number;
  /** Full width in the two-column layout. */
  wide?: boolean;
  /** For slug: the field it is generated from. */
  from?: string;
  options?: Option[];
  /** Fill options from a table at request time. */
  source?: { table: 'project_categories' | 'blog_categories' | 'blog_tags' | 'blogs'; label: string };
  fields?: Field[];
  itemLabel?: string;
  default?: unknown;
  /** Stored through a database function, not a column on the row. */
  virtual?: boolean;
};
export type Section = { title: string; description?: string; aside?: boolean; fields: Field[] };
export type Values = Record<string, unknown>;

const LINK = /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/;
/** Only library images: bundled files or files in this project's storage bucket. */
const IMAGE = new RegExp(`^(/demo/|/(?!/)|${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/storage/v1/object/public/media/)`);

function fieldSchema(f: Field): z.ZodType {
  const needed = `${f.label} is required.`;
  const text = (max: number) => {
    const base = z.string().trim().max(max, `${f.label} must be ${max} characters or fewer.`);
    return f.required ? base.min(1, needed) : base;
  };
  switch (f.type) {
    case 'text': return text(f.max ?? 200);
    case 'textarea': return text(f.max ?? 3000);
    case 'richtext': return text(200_000);
    case 'email': return z.union([f.required ? z.never() : z.literal(''), z.string().trim().pipe(z.email('Enter a valid email address.'))]);
    case 'link': return text(500).refine((v) => !v || LINK.test(v), 'Start with /, #, https://, mailto: or tel:');
    case 'slug': return z.string().trim().min(1, needed).max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens.');
    case 'image': return z.string().nullable().transform((v) => v || null).refine((v) => (v ? IMAGE.test(v) : !f.required), 'Choose an image from the media library.');
    case 'select': return f.source ? z.string().nullable().transform((v) => v || null).pipe(z.uuid('Please choose an option.').nullable()) : z.enum((f.options ?? []).map((o) => o.value) as [string, ...string[]]);
    case 'switch': return z.boolean();
    case 'number': return z.coerce.number({ error: 'Enter a number.' }).int('Enter a whole number.').min(f.min ?? 0).max(f.max ?? 9999);
    case 'date': return z.string().nullable().transform((v) => v || null).refine((v) => (v ? !Number.isNaN(Date.parse(v)) : !f.required), dateError(f));
    case 'lines': return z.array(z.string().trim().max(200)).max(50).transform((a) => a.filter(Boolean));
    case 'checks': return z.array(z.uuid()).max(50);
    case 'list': return z.array(buildSchema(f.fields ?? [])).max(f.max ?? 20, `Use ${f.max ?? 20} items or fewer.`);
    case 'gallery': return z.array(z.object({ url: z.string().regex(IMAGE), alt_text: z.string().trim().max(300), caption: z.string().trim().max(300) })).max(60, 'Use 60 images or fewer.');
  }
}
const dateError = (f: Field) => (f.required ? `${f.label} is required.` : 'Enter a valid date.');

export const buildSchema = (fields: Field[]) => z.object(Object.fromEntries(fields.map((f) => [f.name, fieldSchema(f)])));

export function emptyValue(f: Field): unknown {
  if (f.default !== undefined) return f.default;
  switch (f.type) {
    case 'switch': return false;
    case 'number': return f.min ?? 0;
    case 'lines': case 'checks': case 'list': case 'gallery': return [];
    case 'image': case 'date': return null;
    case 'select': return f.options?.[0]?.value ?? null;
    default: return '';
  }
}
export const emptyValues = (fields: Field[]): Values => Object.fromEntries(fields.map((f) => [f.name, emptyValue(f)]));
/** Fills a form from a database row, adding any key an older record lacks. */
export const fromRow = (fields: Field[], row: Values): Values =>
  Object.fromEntries(fields.map((f) => {
    const value = row[f.name] ?? emptyValue(f);
    return [f.name, f.type === 'list' && Array.isArray(value) ? value.map((item) => fromRow(f.fields ?? [], item as Values)) : value];
  }));

/** Zod issues as { "specifications.0.label": "message" }. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) out[issue.path.join('.')] ??= issue.message;
  return out;
}

export type Column = { name: string; label: string; type?: 'image' | 'text' | 'status' | 'active' | 'featured' | 'date' | 'relation'; from?: string };
export type Resource = {
  key: string; table: string; title: string; singular: string; description: string;
  roles?: Role[];
  titleField: string;
  imageField?: string;
  /** draft/published rows get Save draft and Publish buttons. */
  publishable?: boolean;
  activeField?: boolean;
  ordered?: boolean;
  select?: string;
  columns: Column[];
  sections: Section[];
  publicPath?: string;
  preview?: 'projects' | 'blog';
};
export const allFields = (r: { sections: Section[] }) => r.sections.flatMap((s) => s.fields);
