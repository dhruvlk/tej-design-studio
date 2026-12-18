import Image from 'next/image';
import Link from 'next/link';

export function AuthFrame({ title, text, image, children }: { title: string; text: string; image: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" className="font-display text-2xl font-bold tracking-[-0.05em] text-ink">TEJ Design Studio</Link>
        <div className="m-auto w-full max-w-sm py-12"><h1 className="heading">{title}</h1><p className="mt-2 mb-8">{text}</p>{children}</div>
      </div>
      <div className="relative hidden bg-night lg:block"><Image src={image} alt="" fill priority sizes="55vw" className="object-cover" /></div>
    </main>
  );
}
