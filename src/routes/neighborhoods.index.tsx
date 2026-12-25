import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { config } from '~/config';
import { FULL_VIEW } from '~/data/map';
import { TownMap } from '~/components/map/town-map';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { loadPlaces } from '~/lib/site.functions';
import { cn } from '~/lib/utils';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/neighborhoods/')({
  loader: () => loadPlaces(),
  head: () =>
    seo({
      title: `Neighborhoods of ${config.city} | ${config.brand.name}`,
      description: `Short, frank guides to where to live in ${config.city}: what it costs to park, how long the walk is, and who should think twice.`,
      path: '/neighborhoods'
    }),
  component: PlacesPage
});

function PlacesPage() {
  const places = Route.useLoaderData();
  const [active, setActive] = useState<string | null>(null);
  const guides = places.filter((p) => p.hasGuide);
  const rest = places.filter((p) => !p.hasGuide);
  return (
    <Page>
      <div className='sheet pt-10 md:pt-16'>
        <h1 className='display max-w-4xl'>Where to live in {config.city}</h1>
        <p className='lede mt-5 max-w-2xl text-soft'>
          I’ve carried keys up most of these streets. Each guide ends with who
          should think twice.
        </p>
      </div>
      <div className='mt-10 lg:mt-14 lg:grid lg:grid-cols-12 lg:gap-x-10 lg:px-[clamp(1.25rem,4vw,3.5rem)] lg:mx-auto lg:max-w-[92rem]'>
        <div className='max-lg:px-[clamp(1.25rem,4vw,3.5rem)] lg:col-span-6'>
          <TownMap
            still
            label={`Map of ${config.city} with its neighborhoods`}
            box={FULL_VIEW}
            highlight={active ? [active] : undefined}
            className='aspect-4/3 border border-ink lg:sticky lg:top-24'
          />
        </div>
        <ol
          className='mt-10 lg:col-span-6 lg:mt-0'
          onPointerLeave={() => setActive(null)}
        >
          {guides.map((place, i) => (
            <li
              key={place.id}
              className={cn(i > 0 && 'mt-12 border-t border-line pt-12')}
              onPointerEnter={() => setActive(place.id)}
              onFocus={() => setActive(place.id)}
            >
              <Link
                to='/neighborhoods/$slug'
                params={{ slug: place.slug }}
                className='group block'
              >
                {place.pictures[0] ? (
                  <Photo
                    picture={place.pictures[0]}
                    sizes='(min-width: 62rem) 46vw, 100vw'
                    priority={i === 0}
                    className='aspect-2/1 w-full'
                  />
                ) : null}
                <h2 className='title-1 mt-4 transition-colors group-hover:text-brick max-lg:px-[clamp(1.25rem,4vw,3.5rem)]'>
                  {place.name}
                </h2>
              </Link>
              <p className='mt-2 max-w-xl text-soft max-lg:px-[clamp(1.25rem,4vw,3.5rem)]'>{place.summary}</p>
            </li>
          ))}
          {rest.length ? (
            <li className='mt-12 border-t border-ink pt-6 max-lg:px-[clamp(1.25rem,4vw,3.5rem)]'>
              {rest.map((place) => (
                <div
                  key={place.id}
                  className='mb-5'
                  onPointerEnter={() => setActive(place.id)}
                >
                  <h2 className='title-3'>{place.name}</h2>
                  <p className='mt-1 max-w-xl text-sm text-soft'>
                    {place.summary}{' '}
                    <Link
                      to='/homes'
                      search={{ area: place.slug }}
                      className='link text-ink'
                    >
                      Homes in {place.name}
                    </Link>
                  </p>
                </div>
              ))}
            </li>
          ) : null}
        </ol>
      </div>
    </Page>
  );
}
