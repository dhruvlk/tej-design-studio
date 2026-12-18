import { CircleCheck } from 'lucide-react';
import Image from 'next/image';
import { ButtonLink, CtaBand, IconList, PageHero, ParallaxBand } from '@/components/site/bits';
import { SocialIcon } from '@/components/site/icons';
import { getPage, getTeam } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { lines, paragraphs } from '@/lib/utils';

export async function generateMetadata() {
  const page = await getPage('about');
  return buildMetadata({ title: page.seo_title, description: page.seo_description, path: '/about', image: page.content.hero_image });
}

export default async function AboutPage() {
  const [{ content: c, title }, team] = await Promise.all([getPage('about'), getTeam()]);
  const beliefs = [[c.mission_title, c.mission_text], [c.vision_title, c.vision_text], [c.philosophy_title, c.philosophy_text]].filter(([h]) => h);
  return (
    <>
      <PageHero title={c.hero_title || title} image={c.hero_image} tall />

      <section className="wrap grid gap-16 py-20 lg:grid-cols-[437px_1fr] lg:gap-[34px] lg:py-[104px]">
        <div className="lg:pr-4 lg:pl-[26px]"><IconList items={c.pillars ?? []} /></div>
        <div data-reveal>
          <h2 className="heading">{c.story_heading}</h2>
          <p className="mt-7 font-medium">{c.story_lead}</p>
          <div className="mt-5 space-y-5">{paragraphs(c.story_body).map((t) => <p key={t}>{t}</p>)}</div>
          <ButtonLink href={c.story_button_href} label={c.story_button_label} className="mt-11" />
        </div>
      </section>

      <section className="grid lg:grid-cols-[51%_49%]">
        <div className="bg-accent px-6 py-16 text-white lg:py-20 lg:pr-16 lg:pl-[max(24px,calc(50vw-579px))]">
          <div data-reveal>
            <h2 className="heading text-white">{c.split_heading}</h2>
            <p className="mt-4">{c.split_text}</p>
            <ul className="mt-8 grid gap-x-6 gap-y-2 text-sm font-medium sm:grid-cols-2">
              {lines(c.split_points).map((l) => <li key={l} className="flex items-start gap-2"><CircleCheck className="mt-[7px] size-3.5 shrink-0" aria-hidden />{l}</li>)}
            </ul>
          </div>
        </div>
        {c.split_image && <div className="relative min-h-[320px] overflow-hidden"><Image src={c.split_image} alt="" fill sizes="(min-width:1024px) 49vw, 100vw" className="object-cover" /></div>}
      </section>

      {!!c.stats?.length && (
        <ParallaxBand tint="dark" className="py-[70px]">
          <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {c.stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse text-center">
                <dt className="mt-3 font-display text-base leading-5">{s.label}</dt>
                <dd data-count={s.value} className="font-sans text-[56px] leading-none font-bold">{s.value}</dd>
              </div>
            ))}
          </dl>
        </ParallaxBand>
      )}

      {beliefs.length > 0 && (
        <section className="wrap grid gap-[30px] pt-20 md:grid-cols-3 lg:pt-[100px]">
          {beliefs.map(([heading, text]) => (
            <div key={heading} data-reveal className="border-2 border-t-[8px] border-[#d9d9d9] border-t-accent p-9">
              <h2 className="text-[26px] leading-8 tracking-[-0.05em]">{heading}</h2>
              <p className="mt-4">{text}</p>
            </div>
          ))}
        </section>
      )}

      {team.length > 0 && (
        <section id="team" className="wrap py-20 lg:py-[100px]">
          <div data-reveal className="grid gap-6 lg:grid-cols-[440px_1fr] lg:gap-[30px]"><h2 className="heading">{c.team_heading}</h2><p>{c.team_text}</p></div>
          <ul className="mt-12 grid gap-x-[30px] gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((m) => (
              <li key={m.id} data-reveal className="group">
                <div className="relative aspect-[253/277] overflow-hidden bg-mist">
                  {m.photo_url && <Image src={m.photo_url} alt={`Portrait of ${m.name}`} fill sizes="(min-width:1024px) 347px, (min-width:640px) 50vw, 100vw" className="object-cover grayscale transition-all duration-500 group-hover:scale-[1.03] group-hover:grayscale-0" />}
                </div>
                <h3 className="mt-6 text-base leading-[27px] tracking-[-0.2px]">{m.name}</h3>
                <p className="text-sm">{m.designation}</p>
                {m.bio && <p className="mt-3 text-sm leading-[25px]">{m.bio}</p>}
                <div className="mt-4 flex gap-4">
                  {(['instagram', 'linkedin', 'facebook'] as const).map((n) => m[`${n}_url`] && <a key={n} href={m[`${n}_url`]} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on ${n}`} className="transition-colors hover:text-accent"><SocialIcon name={n} className="size-4" /></a>)}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CtaBand c={c} />
    </>
  );
}
