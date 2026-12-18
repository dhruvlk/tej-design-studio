export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export const slugify = (text: string) =>
  text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);

export const formatDate = (value: string | null | undefined, style: 'long' | 'short' | 'month' = 'long') => {
  if (!value) return '';
  const options: Intl.DateTimeFormatOptions = style === 'month' ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: style, year: 'numeric' };
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(new Date(value));
};

export const formatBytes = (bytes: number) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);

export const lines = (text: string | undefined) => (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
export const paragraphs = (text: string | undefined) => (text ?? '').split(/\n\s*\n/).map((l) => l.trim()).filter(Boolean);

/** Copy of a list with one item moved. Out-of-range targets leave it unchanged. */
export function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
