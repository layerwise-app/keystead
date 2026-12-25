import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { config } from '~/config';
import { monthly } from '~/components/homes/calculator';
import { PlanDrawing } from '~/components/plan/plan-drawing';
import { Mark } from '~/components/site/mark';
import { Photo } from '~/components/site/photo';
import { Button } from '~/components/ui/button';
import {
  facing,
  formatArea,
  formatBeds,
  formatMoney,
  formatPrice,
  formatRoom,
  isClosed,
  STATUS_LABEL,
  TYPE_LABEL
} from '~/lib/format';
import { siteUrl } from '~/lib/site';
import { loadHome } from '~/lib/site.functions';
import { FEATURES } from '~/lib/types';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/homes/$slug_/sheet')({
  loader: async ({ params }) => {
    const data = await loadHome({ data: params.slug });
    if (!data) throw notFound();
    return { home: data.home, url: siteUrl(`/homes/${data.home.slug}`) };
  },
  head: ({ loaderData }) =>
    seo({
      title: `${loaderData?.home.title ?? 'Home'}, 1 page`,
      noindex: true
    }),
  component: SheetPage
});

/** One sheet of A4: what you want in your hand at a viewing. */
function SheetPage() {
  const { home, url } = Route.useLoaderData();
  const { agent, brand } = config;
  const [first, ...rest] = home.pictures;
  const rooms = home.plan.rooms.filter((r) => !r.outdoor).slice(0, 14);
  return (
    <main className='bg-chalk print:bg-white [&_svg]:[--chalk:#fff]'>
      <div className='no-print sheet flex flex-wrap items-center gap-4 border-b border-line py-4 text-sm'>
        <Link to='/homes/$slug' params={{ slug: home.slug }} className='link'>
          Back to {home.title}
        </Link>
        <Button size='sm' className='ml-auto' onClick={() => window.print()}>
          Print this sheet
        </Button>
      </div>
      <article className='mx-auto my-6 w-full max-w-[210mm] bg-white p-5 text-[12px] leading-[1.45] shadow-[0_0_0_1px_var(--line)] sm:p-[12mm] print:m-0 print:max-w-none print:p-0 print:shadow-none'>
        <header className='flex items-center justify-between border-b border-ink pb-2'>
          <p className='flex items-center gap-2 font-display text-lg'>
            <Mark className='size-5' />
            {brand.name}
          </p>
          <p>
            {agent.name}, {agent.phone}
          </p>
        </header>
        <div className='mt-4 flex items-end justify-between gap-6'>
          <div>
            <h1 className='font-display text-[30px] leading-none tracking-[-0.015em]'>
              {home.title}
            </h1>
            <p className='mt-1.5'>
              {home.address}
              {home.neighborhood ? `, ${home.neighborhood.name}` : ''}
            </p>
          </div>
          <p className='figures text-right font-display text-[22px] leading-tight'>
            {formatPrice(home.price, home.deal)}
            <span className='block font-sans text-[12px] text-soft'>
              {STATUS_LABEL[home.status]}
            </span>
          </p>
        </div>
        <div className='mt-3 grid grid-cols-3 gap-1.5'>
          {first ? (
            <Photo
              picture={first}
              sizes='500px'
              priority
              className='col-span-2 row-span-2 h-full w-full'
            />
          ) : null}
          {rest.slice(0, 2).map((p) => (
            <Photo
              key={p.id}
              picture={p}
              sizes='250px'
              priority
              className='aspect-3/2 w-full'
            />
          ))}
        </div>
        <p className='figures mt-3 border-y border-ink py-1.5'>
          {[
            TYPE_LABEL[home.type],
            formatBeds(home.bedrooms),
            `${home.bathrooms} ${home.bathrooms === 1 ? 'bathroom' : 'bathrooms'}`,
            formatArea(home.area),
            home.yearBuilt ? `built ${home.yearBuilt}` : '',
            home.energy ? `energy ${home.energy}` : '',
            `${formatMoney(Math.round(monthly(home.costs)))} a month to run${isClosed(home.status) ? ` when ${home.status}` : ''}`
          ]
            .filter(Boolean)
            .join(', ')}
        </p>
        <div className='mt-3 grid gap-6 sm:grid-cols-[1.25fr_1fr] print:grid-cols-[1.25fr_1fr]'>
          <div>
            <p>{home.summary}</p>
            <div
              className={`mt-3 grid gap-3 ${home.plan.floors.length > 1 ? 'grid-cols-2' : ''}`}
            >
              {home.plan.rooms.length
                ? home.plan.floors.map((name, i) => (
                    <figure key={name}>
                      <PlanDrawing
                        plan={home.plan}
                        floor={i}
                        labels={home.plan.floors.length === 1}
                        small={home.plan.floors.length > 1}
                        className='max-h-[78mm] w-full'
                      />
                      {home.plan.floors.length > 1 ? (
                        <figcaption>{name}</figcaption>
                      ) : null}
                    </figure>
                  ))
                : null}
            </div>
          </div>
          <div>
            <table className='figures w-full'>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id} className='border-b border-line'>
                    <td className='py-[3px]'>{room.name}</td>
                    <td className='py-[3px] text-right whitespace-nowrap'>
                      {formatRoom(room.w, room.d)}
                    </td>
                    <td className='py-[3px] pl-2 text-right text-soft'>
                      {facing(room.windows, home.plan.north)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className='mt-2'>
              {home.features.map((f) => FEATURES[f]).join(', ')}
            </p>
          </div>
        </div>
        <footer className='mt-4 flex justify-between gap-6 max-sm:flex-col max-sm:gap-1 print:flex-row border-t border-ink pt-2 text-soft'>
          <p>{url}</p>
          <p>Measured by {agent.name}. License {agent.license}.</p>
        </footer>
      </article>
    </main>
  );
}
