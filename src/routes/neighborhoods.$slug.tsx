import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { config } from '~/config';
import { QUARTERS } from '~/data/map';
import { HomeCard } from '~/components/homes/home-card';
import { TownMap } from '~/components/map/town-map';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { Button } from '~/components/ui/button';
import { largest, pictureUrl } from '~/lib/pictures';
import { siteUrl } from '~/lib/site';
import { loadGuide } from '~/lib/site.functions';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/neighborhoods/$slug')({
  loader: async ({ params }) => {
    const data = await loadGuide({ data: params.slug });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    const guide = loaderData?.guide;
    if (!guide) return seo({ title: 'Not found', noindex: true });
    const cover = guide.pictures[0];
    return seo({
      title: `Living in ${guide.name}, ${config.city} | ${config.brand.name}`,
      description: guide.summary,
      path: `/neighborhoods/${guide.slug}`,
      type: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: `Living in ${guide.name}`,
        description: guide.summary,
        author: { '@type': 'Person', name: config.agent.name },
        ...(cover
          ? { image: siteUrl(pictureUrl(cover, largest(cover))) }
          : {})
      }
    });
  },
  component: GuidePage
});

function GuidePage() {
  const { guide, homes } = Route.useLoaderData();
  const [cover, second] = guide.pictures;
  const quarter = QUARTERS.find((q) => q.id === guide.id);
  const xs = quarter?.points.map((p) => p.x) ?? [];
  const ys = quarter?.points.map((p) => p.y) ?? [];
  const [lead, ...body] = guide.body;
  return (
    <Page>
      <article>
        {cover ? (
          <Photo
            picture={cover}
            sizes='100vw'
            priority
            className='h-[min(60vw,62dvh)] w-full'
          />
        ) : null}
        <div className='sheet mt-10 grid gap-x-10 gap-y-10 md:mt-14 lg:grid-cols-12'>
          <div className='lg:col-span-7'>
            <h1 className='display'>{guide.name}</h1>
            <p className='lede mt-5 max-w-[36rem]'>{guide.summary}</p>
            <div className='prose-ks mt-8'>
              {lead ? <p>{lead}</p> : null}
              {body.map((p) => (
                <p key={p.slice(0, 40)}>{p}</p>
              ))}
            </div>
          </div>
          <aside className='lg:col-span-4 lg:col-start-9 lg:pt-3'>
            <dl className='border-t border-ink'>
              {guide.facts.map((f) => (
                <div key={f.label} className='border-b border-line py-3'>
                  <dt className='text-sm text-soft'>{f.label}</dt>
                  <dd className='figures font-medium'>{f.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
        <div className='sheet mt-14 grid gap-10 md:mt-20 md:grid-cols-2'>
          {second ? (
            <figure>
              <Photo
                picture={second}
                sizes='(min-width: 48rem) 46vw, 92vw'
                className='aspect-4/3 w-full'
              />
              {second.caption ? (
                <figcaption className='mt-2 text-sm text-soft'>
                  {second.caption}
                </figcaption>
              ) : null}
            </figure>
          ) : null}
          {quarter ? (
            <TownMap
              still
              label={`Map of ${guide.name}`}
              box={{
                x0: Math.min(...xs) - 20,
                x1: Math.max(...xs) + 20,
                y0: Math.min(...ys) - 20,
                y1: Math.max(...ys) + 20
              }}
              highlight={[quarter.id]}
              className='aspect-4/3 self-start border border-ink'
            />
          ) : null}
        </div>
        <div className='sheet mt-14 md:mt-20'>
          <div className='grid gap-8 border-y border-ink py-8 md:grid-cols-2 md:gap-10'>
            <div>
              <h2 className='title-2 text-moss'>Good for</h2>
              <p className='mt-2 max-w-md'>{guide.goodFor}</p>
            </div>
            <div className='max-md:border-t max-md:border-line max-md:pt-8 md:border-l md:border-line md:pl-10'>
              <h2 className='title-2 text-brick'>Think twice</h2>
              <p className='mt-2 max-w-md'>{guide.thinkTwice}</p>
            </div>
          </div>
        </div>
      </article>
      <section aria-labelledby='open' className='sheet mt-20 md:mt-28'>
        <h2 id='open' className='title-1'>
          {homes.length
            ? `Open now in ${guide.name}`
            : `Nothing open in ${guide.name} right now`}
        </h2>
        {homes.length ? (
          <div className='mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3'>
            {homes.map((home) => (
              <HomeCard
                key={home.id}
                home={home}
                sizes='(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 92vw'
              />
            ))}
          </div>
        ) : (
          <div className='mt-6 flex flex-wrap gap-3'>
            <Button asChild>
              <Link to='/homes'>See every open home</Link>
            </Button>
            <Button asChild variant='outline'>
              <Link to='/contact'>Tell me what you’re after</Link>
            </Button>
          </div>
        )}
      </section>
    </Page>
  );
}
