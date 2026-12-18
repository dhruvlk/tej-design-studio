/** Single-series bars. Values are always printed, so hover only adds emphasis and the full wording. */
export function ColumnChart({ data, unit }: { data: { label: string; full: string; value: number }[]; unit: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="flex h-48 items-stretch border-b border-slate-300" aria-label={`${unit} per month`}>
      {data.map((d) => (
        <li key={d.full} tabIndex={0} aria-label={`${d.full}: ${d.value} ${unit}`} className="group relative flex flex-1 flex-col items-center justify-end outline-offset-0">
          <span aria-hidden className="pointer-events-none absolute -top-2 z-10 rounded bg-ink px-2.5 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{d.full}: {d.value}</span>
          <span aria-hidden className="mb-1 text-xs font-medium text-ink">{d.value}</span>
          <span aria-hidden style={{ height: `${(d.value / max) * 125}px` }} className="w-6 rounded-t bg-accent transition-colors group-hover:bg-accent-dark" />
          <span aria-hidden className="absolute top-full pt-1.5 text-xs text-slate-600">{d.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function BarChart({ data, unit }: { data: { label: string; value: number }[]; unit: string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="space-y-1" aria-label={`${unit} per category`}>
      {data.map((d) => (
        <li key={d.label} title={`${d.label}: ${d.value} ${unit}`} className="group grid grid-cols-[minmax(0,9rem)_1fr] items-center gap-3 py-1">
          <span className="truncate text-ink">{d.label}</span>
          <span className="flex items-center gap-2 border-l border-slate-300"><span aria-hidden style={{ width: `${(d.value / max) * 85}%` }} className="h-4 rounded-r bg-accent transition-colors group-hover:bg-accent-dark" /><span className="text-xs font-medium text-ink">{d.value}</span></span>
        </li>
      ))}
    </ul>
  );
}
