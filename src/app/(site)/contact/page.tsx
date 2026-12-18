import { PageHero } from '@/components/site/bits';
import { ContactForm } from '@/components/site/contact-form';
import { SocialLinks } from '@/components/site/icons';
import { getPage, getSettings } from '@/lib/data';
import { buildMetadata } from '@/lib/seo';
import { lines } from '@/lib/utils';

export async function generateMetadata() {
  const page = await getPage('contact');
  return buildMetadata({ title: page.seo_title, description: page.seo_description, path: '/contact', image: page.content.hero_image });
}

export default async function ContactPage() {
  const [{ content: c, title }, s] = await Promise.all([getPage('contact'), getSettings()]);
  return (
    <>
      <PageHero title={c.hero_title || title} image={c.hero_image} />
      {c.intro && <p data-reveal className="wrap py-16 text-center">{c.intro}</p>}

      <section className="bg-[#f8f8f8] py-20">
        <div className="wrap grid gap-10 lg:grid-cols-2 lg:gap-[30px]">
          <h2 data-reveal className="heading">{c.details_heading}</h2>
          <div className="grid gap-x-[30px] gap-y-8 sm:grid-cols-2">
            {c.offices?.map((o) => (
              <div key={o.name} data-reveal className="text-sm leading-[27px]">
                <h3 className="font-sans text-base font-medium text-accent">{o.name}</h3>
                <p className="mt-1.5">{o.address}</p>
                {o.email && <p>Email: <a href={`mailto:${o.email}`} className="link-underline hover:text-accent">{o.email}</a></p>}
                {o.phone && <p>Phone: <a href={`tel:${o.phone.replace(/[^+\d]/g, '')}`} className="link-underline hover:text-accent">{o.phone}</a></p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {c.map_query && (
        <iframe title={`Map showing ${s.studio_name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://maps.google.com/maps?q=${encodeURIComponent(c.map_query)}&output=embed`} className="block h-[360px] w-full border-0 bg-mist grayscale lg:h-[438px]" />
      )}

      <section className="wrap grid gap-14 py-20 lg:grid-cols-[1fr_535px] lg:gap-[30px]">
        <div>
          <h2 className="heading">{c.form_heading}</h2>
          <p className="mt-3 text-sm">{c.form_text}</p>
          <dl className="mt-10 grid gap-8 text-sm sm:grid-cols-2">
            {s.email && <div><dt className="font-display text-base font-bold text-ink">Email</dt><dd><a href={`mailto:${s.email}`} className="link-underline hover:text-accent">{s.email}</a></dd></div>}
            {s.phone && <div><dt className="font-display text-base font-bold text-ink">Phone</dt><dd><a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`} className="link-underline hover:text-accent">{s.phone}</a></dd></div>}
            {s.opening_hours && <div><dt className="font-display text-base font-bold text-ink">Opening hours</dt><dd>{s.opening_hours}</dd></div>}
            <div><dt className="mb-3 font-display text-base font-bold text-ink">Follow us</dt><dd><SocialLinks links={s} tone="outline" /></dd></div>
          </dl>
        </div>
        <ContactForm projectTypes={lines(c.project_types)} budgets={lines(c.budget_ranges)} success={c.success_message || 'Thank you. We will be in touch shortly.'} />
      </section>
    </>
  );
}
