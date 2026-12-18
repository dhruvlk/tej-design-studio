'use client';

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="flex min-h-[80svh] flex-col items-center justify-center bg-night px-6 py-32 text-center text-white">
      <h1 className="heading text-white">This page could not be loaded.</h1>
      <p className="mt-3">The connection to our content dropped for a moment. Please try again.</p>
      <button type="button" onClick={reset} className="btn btn-solid mt-8">Try again</button>
    </section>
  );
}
