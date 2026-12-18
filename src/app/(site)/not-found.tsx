import { ButtonLink } from '@/components/site/bits';

export default function NotFound() {
  return (
    <section className="flex min-h-[80svh] flex-col items-center justify-center bg-night px-6 py-32 text-center text-white">
      <p className="font-display text-[clamp(90px,16vw,200px)] leading-none font-bold tracking-[-0.06em] text-accent">404</p>
      <h1 className="heading mt-4 text-white">This page has moved or never existed.</h1>
      <div className="mt-9 flex flex-wrap justify-center gap-4"><ButtonLink href="/" label="Back home" variant="solid" /><ButtonLink href="/projects" label="See projects" variant="ghost" /></div>
    </section>
  );
}
