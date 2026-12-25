import { Link, useRouter } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  formatArea,
  formatDate,
  formatLength,
  formatMoney,
  formatMonth,
  formatPlot,
  formatPrice,
  isClosed,
  STATUS_LABEL,
  TYPE_LABEL
} from '~/lib/format';
import { lastHome } from '~/lib/last-home';
import type { SlotDay } from '~/lib/slots';
import {
  FEATURES,
  type HomeCard as Card,
  type Neighborhood,
  type PublicHome
} from '~/lib/types';
import { cn } from '~/lib/utils';
import { at, TownMap } from '~/components/map/town-map';
import { LinkedPlan } from '~/components/plan/linked-plan';
import { ArrowLeft } from '~/components/site/icons';
import { Button } from '~/components/ui/button';
import { Calculator, monthly } from './calculator';
import { Gallery } from './gallery';
import { HomeCard } from './home-card';
import { CompareButton, SaveButton } from './save-buttons';
import { ViewingRequest } from './viewing-request';

const ENERGY_COLOR = {
  A: '#2f6b3a',
  B: '#4f7f36',
  C: '#69771f',
  D: '#8a681a',
  E: '#a35a1b',
  F: '#a94e28',
  G: '#94342a'
};

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className='text-sm text-soft'>{label}</dt>
      <dd className='figures mt-0.5 font-medium'>{children}</dd>
    </div>
  );
}

const Section = ({
  id,
  title,
  children,
  className
}: {
  id: string;
  title: string;
  children: ReactNode;
  className?: string;
}) => (
  <section
    aria-labelledby={id}
    className={cn('sheet mt-20 scroll-mt-24 md:mt-28', className)}
  >
    <h2 id={id} className='title-1 mb-8 md:mb-10'>
      {title}
    </h2>
    {children}
  </section>
);

export const locationBox = (p: { x: number; y: number }) => ({
  x0: p.x - 130,
  x1: p.x + 130,
  y0: p.y - 85,
  y1: p.y + 85
});

/** A home's page. Previews show the same one, without the parts that act. */
export function HomeView({
  home,
  similar = [],
  days = [],
  guide,
  preview = false
}: {
  home: PublicHome;
  similar?: Card[];
  days?: SlotDay[];
  guide?: Neighborhood | null;
  preview?: boolean;
}) {
  const router = useRouter();
  const [cameFromList, setCameFromList] = useState(false);
  // Known only in the browser, so the first render must match the server's.
  // oxlint-disable-next-line react/set-state-in-effect
  useEffect(() => setCameFromList(lastHome.wasClicked(home.slug)), [home.slug]);
  const closed = isClosed(home.status);
  const running = monthly(home.costs);
  const share = async () => {
    const url = window.location.href.split('#')[0]!;
    if (navigator.share && window.innerWidth < 800) {
      await navigator.share({ title: home.title, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied.');
    } catch {
      toast('Copy the address of this page to share it.');
    }
  };

  return (
    <article className='pb-20 lg:pb-0'>
      {preview ? null : (
        <div className='sheet flex h-12 items-center text-sm'>
          <Link
            to='/homes'
            className='flex h-full items-center gap-2 hover:text-brick'
            onClick={(event) => {
              if (!cameFromList) return;
              event.preventDefault();
              router.history.back();
            }}
          >
            <ArrowLeft className='size-4.5' />
            {cameFromList ? 'Back to where you were' : 'All homes'}
          </Link>
        </div>
      )}
      <Gallery pictures={home.pictures} />

      <div className='sheet mt-10 grid gap-x-10 gap-y-6 md:mt-14 lg:grid-cols-12'>
        <div className='lg:col-span-7'>
          <h1 className='display'>{home.title}</h1>
          <p className='mt-4 text-lg'>
            {home.address}
            {home.neighborhood ? `, ${home.neighborhood.name}` : ''}
            {home.addressHidden && !closed ? (
              <span className='block text-sm text-soft'>
                The owner has asked me not to publish the number. You get it
                when your viewing is confirmed.
              </span>
            ) : null}
          </p>
        </div>
        <div className='lg:col-span-4 lg:col-start-9 lg:self-end'>
          <p className='title-1 figures'>{formatPrice(home.price, home.deal)}</p>
          <p className='mt-2 text-sm text-soft'>
            <span
              className={cn(
                (closed || home.status === 'under_offer') &&
                  'font-medium text-brick'
              )}
            >
              {STATUS_LABEL[home.status]}
            </span>
            {closed && home.closedAt
              ? ` in ${formatMonth(home.closedAt)}`
              : home.publishedAt
                ? ` since ${formatDate(home.publishedAt)}`
                : ''}
          </p>
        </div>
      </div>

      <div className='sheet mt-8'>
        <dl className='title-block grid-cols-2 max-md:[&>*:nth-child(n+3)]:border-t max-md:[&>*:nth-child(odd)]:border-l-0 max-md:[&>*:nth-child(odd)]:pl-0 md:auto-cols-fr md:grid-flow-col md:[&>*:first-child]:border-l-0 md:[&>*:first-child]:pl-0'>
          <Fact label='Type'>{TYPE_LABEL[home.type]}</Fact>
          <Fact label='Bedrooms'>{home.bedrooms || 'Studio'}</Fact>
          <Fact label='Bathrooms'>{home.bathrooms}</Fact>
          <Fact label='Floor area'>{formatArea(home.area)}</Fact>
          {home.plotArea ? (
            <Fact label='Plot'>{formatPlot(home.plotArea)}</Fact>
          ) : (
            <Fact label='Level'>{home.level || 'Ask me'}</Fact>
          )}
          <Fact label='Built'>{home.yearBuilt ?? 'Unknown'}</Fact>
          <Fact label='Energy rating'>
            {home.energy ? (
              <span
                className='inline-block px-2 leading-6 text-white'
                style={{ background: ENERGY_COLOR[home.energy] }}
              >
                {home.energy}
              </span>
            ) : (
              'Not rated yet'
            )}
          </Fact>
          <Fact label={closed ? 'Status' : 'Free from'}>
            {closed ? STATUS_LABEL[home.status] : home.availableFrom || 'Ask me'}
          </Fact>
        </dl>
        {preview ? null : (
          <div className='mt-4 flex flex-wrap gap-x-7 gap-y-2 text-sm'>
            <SaveButton slug={home.slug} title={home.title} withLabel className='min-h-9' />
            <CompareButton slug={home.slug} />
            <button type='button' onClick={share} className='link'>
              Share
            </button>
            <Link
              to='/homes/$slug/sheet'
              params={{ slug: home.slug }}
              className='link self-center'
            >
              1-page sheet to print
            </Link>
          </div>
        )}
      </div>

      <div className='sheet mt-14 grid gap-x-10 gap-y-14 md:mt-20 lg:grid-cols-12'>
        <div className='lg:col-span-7'>
          {home.summary ? (
            <p className='lede mb-8 max-w-[34rem]'>{home.summary}</p>
          ) : null}
          <div className='prose-ks'>
            {home.description.split(/\n\s*\n/).map((p) => (
              <p key={p.slice(0, 40)}>{p}</p>
            ))}
          </div>
          {home.features.length ? (
            <ul className='mt-8 flex max-w-[38rem] flex-wrap gap-x-6 gap-y-1.5 border-t border-line pt-4 text-sm'>
              {home.features.map((f) => (
                <li key={f}>{FEATURES[f]}</li>
              ))}
            </ul>
          ) : null}
        </div>
        {preview ? null : (
          <aside
            id='viewing'
            className='scroll-mt-20 lg:col-span-4 lg:col-start-9'
          >
            <div className='border border-ink bg-paper p-5 sm:p-6'>
              <ViewingRequest home={home} days={days} />
            </div>
          </aside>
        )}
      </div>

      {home.plan.rooms.length ? (
        <Section id='plan' title='The plan'>
          <LinkedPlan plan={home.plan} pictures={home.pictures} />
        </Section>
      ) : null}

      <Section
        id='costs'
        title={closed ? 'What it cost to live here' : 'What it costs to live here'}
      >
        <div className='grid gap-12 lg:grid-cols-12 lg:gap-10'>
          <div className='lg:col-span-5'>
            <h3 className='title-3 mb-4'>Running costs</h3>
            {home.costs.length ? (
              <dl className='figures border-t border-ink'>
                {home.costs.map((c) => (
                  <div
                    key={c.label}
                    className='flex justify-between gap-4 border-b border-line py-2.5'
                  >
                    <dt>{c.label}</dt>
                    <dd className='text-right whitespace-nowrap'>
                      {formatMoney(c.amount)}{' '}
                      <span className='text-soft'>a {c.per}</span>
                    </dd>
                  </div>
                ))}
                <div className='flex justify-between gap-4 py-2.5 font-medium'>
                  <dt>Together</dt>
                  <dd>{formatMoney(Math.round(running))} a month</dd>
                </div>
              </dl>
            ) : (
              <p className='text-soft'>{closed ? 'No bills on record.' : 'Ask me for the latest bills.'}</p>
            )}
          </div>
          {closed ? (
            <p className='max-w-md text-soft lg:col-span-5 lg:col-start-7'>
              A record of the running costs when this home was{' '}
              {home.status === 'sold' ? 'sold' : 'let'}
              {home.closedAt ? ` in ${formatMonth(home.closedAt)}` : ''}. They
              are not kept up to date.
            </p>
          ) : (
            <div className='lg:col-span-6 lg:col-start-7'>
              <h3 className='title-3 mb-4'>
                {home.deal === 'rent' ? 'Rent and costs' : 'If you borrow'}
              </h3>
              <Calculator home={home} />
            </div>
          )}
        </div>
      </Section>

      <Section
        id='place'
        title={
          home.neighborhood ? `Around it: ${home.neighborhood.name}` : 'Around it'
        }
      >
        <div className='grid gap-10 lg:grid-cols-12'>
          <div className='lg:col-span-7'>
            {home.position ? (
              <TownMap
                still
                label={`Map around ${home.address}`}
                box={locationBox(home.position)}
                className='aspect-3/2 border border-ink'
              >
                <span className='town-map-at' style={at(home.position)}>
                  {home.addressHidden ? (
                    <span
                      className='absolute -translate-1/2 rounded-full border border-dashed border-brick bg-brick/12'
                      style={{
                        width: 'calc(88 * var(--s))',
                        height: 'calc(88 * var(--s))'
                      }}
                    />
                  ) : (
                    <svg
                      viewBox='0 0 24 34'
                      className='absolute w-6 -translate-x-1/2 -translate-y-full text-brick'
                      aria-hidden
                    >
                      <path d='M12 20v13' stroke='currentColor' strokeWidth='2' />
                      <path d='M2 2h20v18H2z' fill='currentColor' />
                    </svg>
                  )}
                </span>
              </TownMap>
            ) : null}
            {home.addressHidden ? (
              <p className='mt-2 text-sm text-soft'>
                The circle shows the area, not the house. It is about{' '}
                {formatLength(400).replace('.0', '')} across.
              </p>
            ) : null}
          </div>
          <div className='lg:col-span-5'>
            {home.nearby.length ? (
              <>
              <h3 className='title-3 mb-3'>
                Minutes away, on foot unless it says otherwise
              </h3>
              <ul className='figures border-t border-ink'>
                {home.nearby.map((n) => (
                  <li
                    key={n.name}
                    className='flex justify-between gap-4 border-b border-line py-2.5'
                  >
                    <span>
                      {n.name} <span className='text-soft'>{n.kind}</span>
                    </span>
                    <span className='whitespace-nowrap'>
                      {n.minutes} min
                    </span>
                  </li>
                ))}
              </ul>
              </>
            ) : null}
            {guide ? (
              <div className='mt-8'>
                <p>{guide.summary}</p>
                <Link
                  to='/neighborhoods/$slug'
                  params={{ slug: guide.slug }}
                  className='link mt-3 inline-block'
                >
                  Read my guide to {guide.name}
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </Section>

      {similar.length ? (
        <Section id='similar' title='You might also like'>
          <div className='grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3'>
            {similar.map((s) => (
              <HomeCard
                key={s.id}
                home={s}
                sizes='(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 92vw'
              />
            ))}
          </div>
        </Section>
      ) : null}

      {preview || closed ? null : (
        <div className='fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-ink bg-chalk px-5 py-3 lg:hidden'>
          <div className='min-w-0'>
            <p className='truncate text-sm'>{home.title}</p>
            <p className='figures font-medium'>
              {formatPrice(home.price, home.deal)}
            </p>
          </div>
          <Button asChild>
            <a href='#viewing'>Request a viewing</a>
          </Button>
        </div>
      )}
    </article>
  );
}
