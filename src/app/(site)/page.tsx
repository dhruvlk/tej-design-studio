import { Check } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { ButtonLink, CtaBand, ParallaxBand } from '@/components/site/bits';
import { BlogTile, ProjectMetro, ProjectTile } from '@/components/site/cards';
import { HeroSlider } from '@/components/site/hero-slider';
import { ItemIcon } from '@/components/site/icons';
import { TestimonialSlider } from '@/components/site/testimonial-slider';
import { getPage, getProjects, getRecentBlogs, getServices, getSettings, getTestimonials } from '@/lib/data';
import { SITE_URL } from '@/lib/env';
import { absolute, buildMetadata, jsonLd } from '@/lib/seo';
import { lines, paragraphs } from '@/lib/utils';

export async function generateMetadata() {
  const page = await getPage('home');
  return buildMetadata({ title: page.seo_title, description: page.seo_description, path: '/' });
}

export default async function HomePage() {
  const [{ content: c }, projects, services, testimonials, posts, s] = await Promise.all([getPage('home'), getProjects(), getServices(), getTestimonials(), getRecentBlogs(3), getSettings()]);
  const featured = projects.filter((p) => p.is_featured).slice(0, 8);
  // Newest non-featured work first, topped up so the grid always ends on a full row of three.
  const pool = [...projects.filter((p) => !featured.includes(p)), ...featured];
  const portfolio = pool.slice(0, pool.length >= 6 ? 6 : pool.length >= 3 ? 3 : pool.length);
  const organisation = {
    '@context': 'https://schema.org', '@type': 'ProfessionalService', name: s.studio_name, url: SITE_URL, description: s.seo_description, email: s.email, telephone: s.phone, address: s.address,
    image: s.seo_image ? absolute(s.seo_image) : undefined, sameAs: [s.instagram_url, s.facebook_url, s.pinterest_url, s.linkedin_url].filter(Boolean),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organisation) }} />
      {!!c.hero_slides?.length && <HeroSlider slides={c.hero_slides} />}

      {/* Introduction: text with an offset photograph on a grey panel */}
      <section className="relative overflow-hidden lg:h-[646px]">
        <div className="absolute inset-y-0 right-0 hidden w-[36.4%] bg-[#e5e5e5] lg:block" />
        <div className="mx-auto grid max-w-[1440px] lg:h-full lg:grid-cols-[46%_54%]">
          <div data-reveal className="px-6 py-16 lg:self-center lg:py-0 lg:pr-0 lg:pl-[max(24px,calc(50vw-579px))] min-[1440px]:pl-[141px]!">
            <h2 className="heading">{c.intro_heading}</h2>
            <p className="mt-4 font-medium">{c.intro_lead}</p>
            <div className="mt-8 space-y-5">{paragraphs(c.intro_body).map((t) => <p key={t}>{t}</p>)}</div>
            <ButtonLink href={c.intro_button_href} label={c.intro_button_label} className="mt-9" />
          </div>
          {c.intro_image && (
            <div data-reveal="right" className="relative h-[340px] lg:my-[57px] lg:ml-20 lg:h-auto lg:min-[1440px]:mr-[calc(50%-50vw+220px)]">
              <Image src={c.intro_image} alt="The studio team at work" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover grayscale" />
            </div>
          )}
        </div>
      </section>

      {/* Process: three blue-topped cards, then heading and text side by side */}
      <section className="wrap py-20 lg:py-[110px]">
        <ul className="grid gap-[30px] md:grid-cols-3">
          {c.approach_items?.map((item) => (
            <li key={item.title} data-reveal className="border-t-[8px] border-accent px-10 pt-[46px] text-center">
              <ItemIcon name={item.icon} className="mx-auto size-[60px] text-accent" />
              <h3 className="mt-7 text-xl leading-7 tracking-[-0.2px]">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-[25px]">{item.text}</p>
            </li>
          ))}
        </ul>
        <div data-reveal className="mt-[70px] grid gap-6 lg:grid-cols-[440px_1fr] lg:gap-[30px]">
          <h2 className="heading">{c.approach_heading}</h2>
          <p>{c.approach_text}</p>
        </div>
      </section>

      {/* Expertise: blue band with three ruled columns */}
      {!!c.expertise_columns?.length && (
        <ParallaxBand image={c.expertise_image} tint="blue" className="py-20 lg:py-[100px]">
          <div className="wrap">
            <h2 data-reveal className="display text-center text-white">{c.expertise_heading}</h2>
            <div className="mt-12 grid gap-12 md:grid-cols-3 md:gap-[30px] lg:mt-16">
              {c.expertise_columns.map((col) => (
                <div key={col.title} data-reveal>
                  <h3 className="text-xl tracking-[-0.2px] text-white">{col.title}</h3>
                  <ul className="mt-6 space-y-4 border-l border-white/70 pl-5">
                    {lines(col.lines).map((line) => {
                      const [title, detail] = line.split('|').map((x) => x.trim());
                      return <li key={line}><span className="block font-bold uppercase">{title}</span>{detail}</li>;
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-14 text-center"><ButtonLink href={c.expertise_button_href} label={c.expertise_button_label} variant="white" /></div>
          </div>
        </ParallaxBand>
      )}

      {/* Services: bordered cards with a blue cap */}
      {services.length > 0 && (
        <section id="services" className="wrap py-20 lg:py-[110px]">
          <div data-reveal className="grid gap-6 lg:grid-cols-[440px_1fr] lg:gap-[30px]">
            <h2 className="heading">{c.services_heading}</h2>
            <p>{c.services_text}</p>
          </div>
          <div className="mt-14 grid gap-[28px] sm:grid-cols-2 lg:grid-cols-3">
            {services.map((sv) => (
              <article key={sv.id} data-reveal className="group flex flex-col border-2 border-t-[8px] border-[#d9d9d9] border-t-accent">
                {sv.image_url && <div className="relative aspect-[5/3] overflow-hidden"><Image src={sv.image_url} alt="" fill sizes="(min-width:1024px) 350px, (min-width:640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" /></div>}
                <div className="flex flex-1 flex-col p-9">
                  <h3 className="text-[26px] leading-8 tracking-[-0.05em] text-accent">{sv.title}</h3>
                  <p className="mt-3 text-sm leading-[25px]">{sv.summary}</p>
                  <ul className="mt-5 space-y-2.5 text-sm">{sv.features.map((f) => <li key={f} className="flex gap-2.5"><Check className="mt-1.5 size-4 shrink-0 text-accent" aria-hidden />{f}</li>)}</ul>
                </div>
              </article>
            ))}
            {services.length % 3 !== 0 && c.cta_heading && (
              <div data-reveal className="flex flex-col justify-center bg-accent p-9">
                <h3 className="text-[26px] leading-8 tracking-[-0.05em] text-white">{c.cta_heading}</h3>
                <p className="mt-3 text-white">{c.cta_text}</p>
                <div className="mt-7"><ButtonLink href={c.cta_button_href} label={c.cta_button_label} variant="white" className="px-7" /></div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Featured projects: full-width metro masonry */}
      {featured.length > 0 && (
        <section aria-labelledby="featured" className="pb-7">
          <h2 id="featured" data-reveal className="display mb-14 text-center">{c.featured_heading}</h2>
          <ProjectMetro projects={featured} />
        </section>
      )}

      {c.statement_heading && (
        <ParallaxBand image={c.statement_image} tint="dark" className="py-24 lg:py-[130px]">
          <div data-reveal className="wrap text-center">
            <h2 className="heading text-white">{c.statement_heading}</h2>
            <p className="mx-auto mt-5 max-w-[880px] font-medium">{c.statement_text}</p>
          </div>
        </ParallaxBand>
      )}

      {portfolio.length > 0 && (
        <section aria-labelledby="portfolio" className="bg-mist py-20 lg:py-[84px]">
          <div className="wrap">
            <div data-reveal className="text-center">
              <h2 id="portfolio" className="display">{c.portfolio_heading}</h2>
              <p className="mx-auto mt-7 max-w-[720px]">{c.portfolio_text}</p>
            </div>
            <div className="mt-12 grid items-start gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
              {portfolio.map((p) => <div key={p.id} data-reveal><ProjectTile project={p} caption={false} /></div>)}
            </div>
            <div className="mt-12 text-center"><ButtonLink href="/projects" label="All projects" /></div>
          </div>
        </section>
      )}

      {testimonials.length > 0 && <ParallaxBand image={c.testimonials_image} tint="blue" className="pt-[88px] pb-14"><TestimonialSlider items={testimonials} /></ParallaxBand>}

      {posts.length > 0 && (
        <section className="wrap py-20 lg:py-[100px]">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-[620px]"><h2 className="display">{c.journal_heading}</h2><p className="mt-6">{c.journal_text}</p></div>
            <Link href="/blog" className="link-underline pb-1 text-sm font-bold tracking-[1px] text-accent uppercase">All articles</Link>
          </div>
          <div className="mt-12 grid gap-x-[22px] gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{posts.map((b) => <BlogTile key={b.id} post={b} />)}</div>
        </section>
      )}

      <CtaBand c={c} />
    </>
  );
}
