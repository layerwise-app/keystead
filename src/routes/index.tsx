import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { config } from '~/config';
import { photo } from '~/data/photos';
import { stories } from '~/data/stories';
import { FULL_VIEW } from '~/data/map';
import { HomeCard, useLastHome } from '~/components/homes/home-card';
import { SearchBlock } from '~/components/homes/search-block';
import { TownMap } from '~/components/map/town-map';
import { PlanDrawing, extent } from '~/components/plan/plan-drawing';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { Button } from '~/components/ui/button';
import {
  count,
  formatLength,
  formatMonth,
  formatPrice,
  STATUS_LABEL
} from '~/lib/format';
import { lastHome } from '~/lib/last-home';
import { siteUrl } from '~/lib/site';
import { loadFrontPage, loadHome } from '~/lib/site.functions';
import { cn } from '~/lib/utils';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/')({
  loader: async () => {
    const front = await loadFrontPage();
    const first = front.featured[0];
    const lead = first
      ? ((await loadHome({ data: first.slug }))?.home ?? null)
      : null;
    return { ...front, plan: lead?.plan ?? null };
  },
  head: () =>
    seo({
      title: `${config.brand.name} | ${config.agent.name}, estate agent in ${config.city}`,
      description: config.brand.description,
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'RealEstateAgent',
        name: config.brand.name,
        url: siteUrl('/'),
        image: siteUrl('/og-image.jpg'),
        telephone: config.agent.phone,
        email: config.agent.email,
        founder: { '@type': 'Person', name: config.agent.name },
        address: {
          '@type': 'PostalAddress',
          streetAddress: config.agent.office.street,
          postalCode: config.agent.office.postcode,
          addressLocality: config.agent.office.city,
          addressCountry: config.agent.office.country
        },
        areaServed: config.city,
        openingHours: 'Mo-Sa 09:00-18:00'
      }
    }),
  component: FrontPage
});

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function FrontPage() {
  const travelling = useLastHome();
  const { featured, closed, neighborhoods, counts, open, plan } =
    Route.useLoaderData();
  const [lead, ...others] = featured;
  const { agent, city } = config;
  const story = stories[0]!;
  const [quarter, setQuarter] = useState<string | null>(null);
  const size = plan ? extent(plan.rooms.filter((r) => !r.outdoor && r.floor === 0)) : null;

  return (
    <Page>
      <section className='sheet pt-8 md:pt-12'>
        <div className='grid items-end gap-x-10 gap-y-6 lg:grid-cols-12'>
          <h1 className='display lg:col-span-8'>
            I sell a few homes at a time, and I measure every one myself.
          </h1>
          <p className='max-w-sm text-soft lg:col-span-4 lg:pb-2'>
            I’m {agent.name}. I’ve worked in {city} since {agent.since}. You’ll
            find the plan, the bills and the faults here, before you ask.
          </p>
        </div>
        <div className='mt-8 md:mt-10'>
          <SearchBlock places={neighborhoods} total={open.total} />
        </div>
      </section>

      {lead?.cover ? (
        <section
          aria-label='Featured homes'
          className='sheet mt-10 md:mt-12'
        >
          <div className='grid lg:grid-cols-12'>
            <Link
              to='/homes/$slug'
              params={{ slug: lead.slug }}
              onClick={() => lastHome.set(lead.slug)}
              className='lg:col-span-8'
              aria-label={lead.title}
              tabIndex={-1}
            >
              <Photo
                picture={lead.cover}
                sizes='(min-width: 62rem) 66vw, 92vw'
                priority
                className={cn(
                  'aspect-3/2 w-full lg:aspect-auto lg:h-full lg:min-h-[36rem]',
                  travelling === lead.slug && 'home-picture'
                )}
              />
            </Link>
            <div className='flex flex-col justify-between border border-t-0 border-ink bg-paper p-5 lg:col-span-4 lg:border-t lg:border-l-0 lg:p-7'>
              <div>
                <h2 className='title-1'>
                  <Link
                    to='/homes/$slug'
                    params={{ slug: lead.slug }}
                    onClick={() => lastHome.set(lead.slug)}
                    className='hover:text-moss'
                  >
                    {lead.title}
                  </Link>
                </h2>
                <p className='figures mt-2 font-medium'>
                  {formatPrice(lead.price, lead.deal)}
                </p>
                <p className='mt-3 text-sm text-soft'>{lead.summary}</p>
              </div>
              {plan && size ? (
                <PlanDrawing
                  plan={plan}
                  labels={false}
                  small
                  title={`Floor plan of ${lead.title}, ${formatLength(size.x1 - size.x0)} by ${formatLength(size.y1 - size.y0)}`}
                  className='mx-auto mt-6 max-h-72 w-full max-w-md'
                />
              ) : null}
            </div>
          </div>
          <div className='mt-12 grid gap-x-10 gap-y-12 md:mt-16 md:grid-cols-12'>
            {others.map((home, i) => (
              <HomeCard
                key={home.id}
                home={home}
                sizes='(min-width: 48rem) 50vw, 92vw'
                className={
                  i === 0 ? 'md:col-span-7' : 'md:col-span-5 md:mt-28'
                }
              />
            ))}
          </div>
          <div className='mt-10'>
            <Button asChild variant='outline'>
              <Link to='/homes'>
                All {count(open.total, 'open home')} on the map
              </Link>
            </Button>
          </div>
        </section>
      ) : null}

      <section
        aria-labelledby='places'
        className='sheet mt-24 md:mt-36'
        onPointerLeave={() => setQuarter(null)}
      >
        <div className='grid gap-x-10 gap-y-8 lg:grid-cols-12'>
          <div className='lg:col-span-5'>
            <h2 id='places' className='title-1'>
              Seven neighborhoods, one harbor
            </h2>
            <ul className='mt-8 border-t border-ink'>
              {neighborhoods.map((n) => (
                <li key={n.id} className='border-b border-line'>
                  <Link
                    {...(n.hasGuide
                      ? {
                          to: '/neighborhoods/$slug' as const,
                          params: { slug: n.slug }
                        }
                      : { to: '/homes' as const, search: { area: n.slug } })}
                    onPointerEnter={() => setQuarter(n.id)}
                    onFocus={() => setQuarter(n.id)}
                    className='flex items-baseline justify-between gap-4 py-3 transition-colors hover:text-brick'
                  >
                    <span className='title-3'>{n.name}</span>
                    <span className='figures text-sm text-soft'>
                      {counts[n.id] ? count(counts[n.id]!, 'home') : 'None now'}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <TownMap
            still
            label={`Map of the neighborhoods of ${city}`}
            box={FULL_VIEW}
            highlight={quarter ? [quarter] : undefined}
            className='aspect-4/3 border border-ink lg:col-span-7'
          />
        </div>
      </section>

      <section
        aria-labelledby='story'
        className='mt-24 border-y border-ink bg-paper md:mt-36'
      >
        <div className='sheet grid gap-x-10 gap-y-8 py-14 md:grid-cols-12 md:py-20'>
          <h2 id='story' className='sr-only'>
            A client’s story
          </h2>
          <figure className='md:col-span-8'>
            <blockquote className='title-1'>“{story.quote}”</blockquote>
            <figcaption className='mt-6'>
              {story.name}
              <span className='text-soft'>, {lowerFirst(story.what)}</span>
            </figcaption>
          </figure>
          <div className='md:col-span-4'>
            <Photo
              picture={photo('quince-street', 3)}
              sizes='(min-width: 48rem) 30vw, 92vw'
              className='aspect-3/2 w-full'
            />
            <p className='mt-4 text-sm text-soft'>{story.detail}</p>
            <Link to='/selling' className='link mt-3 inline-block text-sm'>
              Five more, and how I sell
            </Link>
          </div>
        </div>
      </section>

      {closed.length ? (
        <section aria-labelledby='closed' className='sheet mt-24 md:mt-36'>
          <h2 id='closed' className='title-1'>
            Recently sold and let
          </h2>
          <ul className='mt-8 border-t border-ink'>
            {closed.map((home) => (
              <li key={home.id} className='border-b border-line'>
                <Link
                  to='/homes/$slug'
                  params={{ slug: home.slug }}
                  className='group grid grid-cols-[6rem_1fr] items-center gap-x-5 py-4 md:grid-cols-[9rem_1.4fr_1fr_1fr_8rem]'
                >
                  {home.cover ? (
                    <Photo
                      picture={home.cover}
                      sizes='144px'
                      className='row-span-2 aspect-3/2 w-full md:row-span-1'
                    />
                  ) : (
                    <span />
                  )}
                  <span className='title-3 group-hover:text-brick'>
                    {home.title}
                  </span>
                  <span className='hidden text-sm text-soft md:block'>
                    {home.neighborhood?.name}
                  </span>
                  <span className='figures text-sm text-soft'>
                    {STATUS_LABEL[home.status]}
                    {home.closedAt ? ` in ${formatMonth(home.closedAt)}` : ''}
                  </span>
                  <span className='figures hidden text-right text-sm md:block'>
                    {home.publishedAt && home.closedAt
                      ? `after ${count(Math.max(1, Math.round((home.closedAt - home.publishedAt) / 86_400_000)), 'day')}`
                      : ''}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}
