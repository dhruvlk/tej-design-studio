export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse">
      <div className="mb-8 h-9 w-56 rounded-md bg-slate-200" />
      <div className="space-y-px overflow-hidden rounded-xl border border-slate-200">
        {Array.from({ length: 7 }, (_, i) => <div key={i} className="flex h-18 items-center gap-4 bg-white px-4"><div className="size-12 rounded-md bg-slate-100" /><div className="h-3 w-1/3 rounded bg-slate-200" /><div className="ml-auto h-3 w-24 rounded bg-slate-100" /></div>)}
      </div>
    </div>
  );
}
