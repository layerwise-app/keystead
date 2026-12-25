import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, type ReactNode } from 'react';
import { toast } from 'sonner';
import { config } from '~/config';
import { monthly } from '~/components/homes/calculator';
import { SaveButton } from '~/components/homes/save-buttons';
import { EmptyPlot } from '~/components/NotFound';
import { PlanDrawing } from '~/components/plan/plan-drawing';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { Button } from '~/components/ui/button';
import {
  facing,
  formatArea,
  formatBeds,
  formatMoney,
  formatPlot,
  formatPrice,
  STATUS_LABEL,
  TYPE_LABEL
} from '~/lib/format';
import { setLists, useLists } from '~/lib/shortlist';
import { loadComparison } from '~/lib/site.functions';
import { readSlugs } from '~/lib/slugs';
import { FEATURE_KEYS, FEATURES, type PublicHome } from '~/lib/types';
import { cn } from '~/lib/utils';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/compare')({
  validateSearch: (raw: Record<string, unknown>): { homes?: string } => ({
    homes: readSlugs(raw.homes, config.limits.compare)
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    deps.homes ? loadComparison({ data: deps.homes.split(',') }) : [],
  head: () =>
    seo({ title: `Compare homes | ${config.brand.name}`, noindex: true }),
  component: ComparePage
});

type Row = {
  label: string;
  value: (home: PublicHome) => string;
  /** Lower or higher is usually better, which earns a mark. */
  best?: { of: (home: PublicHome) => number | null; way: 'low' | 'high' };
};

const mainRoom = (home: PublicHome) =>
  home.plan.rooms
    .filter((r) => !r.outdoor && r.windows.length)
    .sort((a, b) => b.w * b.d - a.w * a.d)[0];

const ROWS: Row[] = [
  {
    label: 'Price',
    value: (h) => formatPrice(h.price, h.deal),
    best: { of: (h) => h.price, way: 'low' }
  },
  {
    label: 'Price per area',
    value: (h) =>
      h.area
        ? `${formatMoney(h.price / (config.units === 'ft2' ? h.area * 10.7639 : h.area))} per ${config.units === 'ft2' ? 'sq ft' : 'm²'}`
        : 'Unknown',
    best: { of: (h) => (h.area ? h.price / h.area : null), way: 'low' }
  },
  {
    label: 'Running costs',
    value: (h) => `${formatMoney(Math.round(monthly(h.costs)))} a month`,
    best: { of: (h) => Math.round(monthly(h.costs)), way: 'low' }
  },
  { label: 'Status', value: (h) => STATUS_LABEL[h.status] },
  { label: 'Type', value: (h) => TYPE_LABEL[h.type] },
  {
    label: 'Floor area',
    value: (h) => formatArea(h.area),
    best: { of: (h) => h.area, way: 'high' }
  },
  {
    label: 'Bedrooms',
    value: (h) => formatBeds(h.bedrooms),
    best: { of: (h) => h.bedrooms, way: 'high' }
  },
  { label: 'Bathrooms', value: (h) => String(h.bathrooms) },
  {
    label: 'Largest room',
    value: (h) => {
      const r = mainRoom(h);
      return r
        ? `${formatArea(r.w * r.d)}, faces ${facing(r.windows, h.plan.north)}`
        : 'Not drawn';
    }
  },
  { label: 'Plot', value: (h) => (h.plotArea ? formatPlot(h.plotArea) : 'None') },
  {
    label: 'Energy rating',
    value: (h) => h.energy ?? 'Not rated',
    best: { of: (h) => (h.energy ? h.energy.charCodeAt(0) : null), way: 'low' }
  },
  { label: 'Built', value: (h) => String(h.yearBuilt ?? 'Unknown') },
  { label: 'Level', value: (h) => h.level || 'Ask me' },
  { label: 'Neighborhood', value: (h) => h.neighborhood?.name ?? '' },
  { label: 'Free from', value: (h) => h.availableFrom || 'Ask me' }
];

function ComparePage() {
  const homes = Route.useLoaderData();
  const { homes: asked } = Route.useSearch();
  const navigate = useNavigate({ from: '/compare' });
  // A shared comparison becomes yours, so the buttons on cards agree with it.
  useEffect(() => {
    if (asked) setLists({ compare: asked.split(',') });
  }, [asked]);
  // Without homes in the address, it shows the ones picked in this browser.
  const { compare } = useLists();
  const mine = asked ? '' : compare.join(',');
  useEffect(() => {
    if (mine) void navigate({ search: { homes: mine }, replace: true });
  }, [mine, navigate]);

  if (mine) return (
      <Page>
        <div className='min-h-screen' />
      </Page>
    );
  if (!homes.length)
    return (
      <Page>
        <div className='sheet min-h-[60vh] pt-10 md:pt-16'>
          <h1 className='title-1'>Compare up to {config.limits.compare} homes</h1>
          <EmptyPlot className='mt-8 max-w-xs' />
          <p className='mt-6 max-w-md text-soft'>
            Press Compare on two or three homes and they line up here, with the
            differences marked.
          </p>
          <Button asChild className='mt-6'>
            <Link to='/homes'>Pick homes to compare</Link>
          </Button>
        </div>
      </Page>
    );

  const remove = (slug: string) => {
    const rest = homes.filter((h) => h.slug !== slug).map((h) => h.slug);
    setLists({ compare: rest });
    void navigate({ search: { homes: rest.join(',') || undefined } });
  };
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Link to this comparison copied.');
    } catch {
      toast('Copy the address of this page to share it.');
    }
  };
  // A rent and a price can't be ranked against each other.
  const sameDeal = homes.every((h) => h.deal === homes[0]!.deal);
  const cols =
    homes.length === 3
      ? 'grid-cols-[repeat(3,minmax(11rem,1fr))] md:grid-cols-[9rem_repeat(3,minmax(0,1fr))]'
      : homes.length === 2
        ? 'grid-cols-2 md:grid-cols-[9rem_repeat(2,minmax(0,1fr))]'
        : 'grid-cols-1 md:grid-cols-[9rem_minmax(0,1fr)]';

  const line = (label: string, cells: ReactNode[], differs: boolean) => (
    <div
      key={label}
      role='row'
      className={cn('grid border-b border-line', cols)}
    >
      <div
        role='rowheader'
        className='py-3 text-sm text-soft max-md:sticky max-md:left-0 max-md:col-span-full max-md:w-fit max-md:pb-0'
      >
        {label}
      </div>
      {cells.map((cell, i) => (
        <div
          key={homes[i]!.id}
          role='cell'
          className={cn(
            'py-3 pr-3 max-md:pt-0.5 md:border-l md:border-line md:pl-4',
            i > 0 && 'max-md:border-l max-md:border-line max-md:pl-3',
            differs ? 'font-medium' : 'text-soft'
          )}
        >
          {cell}
        </div>
      ))}
    </div>
  );

  return (
    <Page>
      <div className='sheet pt-10 md:pt-16'>
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div>
            <h1 className='title-1'>Side by side</h1>
            <p className='mt-2 text-sm text-soft'>
              Differences are set in ink, and{' '}
              <span className='border-b-2 border-brick text-ink'>
                underlined
              </span>{' '}
              where one home does better. What they share is gray.
            </p>
          </div>
          <button type='button' className='link text-sm' onClick={share}>
            Copy a link to this comparison
          </button>
        </div>
        <div
          className='mt-8 overflow-x-auto'
          tabIndex={0}
          role='region'
          aria-label='Comparison'
        >
          <div
            role='table'
            aria-label='Homes compared'
            className={cn('figures', homes.length === 3 && 'max-md:min-w-[36rem]')}
          >
            <div role='row' className={cn('grid', cols)}>
              <div role='columnheader' className='max-md:hidden'>
                <span className='sr-only'>What</span>
              </div>
              {homes.map((home, i) => (
                <div
                  key={home.id}
                  role='columnheader'
                  className={cn(
                    'relative pr-3 pb-4 md:border-l md:border-line md:pl-4',
                    i > 0 && 'max-md:border-l max-md:border-line max-md:pl-3'
                  )}
                >
                  {home.cover ? (
                    <Photo
                      picture={home.cover}
                      sizes='(min-width: 48rem) 28vw, 46vw'
                      priority
                      className='aspect-3/2 w-full'
                    />
                  ) : null}
                  <h2 className='title-3 mt-3'>
                    <Link
                      to='/homes/$slug'
                      params={{ slug: home.slug }}
                      className='link decoration-transparent'
                    >
                      {home.title}
                    </Link>
                  </h2>
                  <div className='mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm'>
                    <SaveButton slug={home.slug} title={home.title} withLabel />
                    <button
                      type='button'
                      onClick={() => remove(home.slug)}
                      className='link'
                      aria-label={`Remove ${home.title}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className='border-t border-ink'>
              {ROWS.map((row) => {
                const values = homes.map(row.value);
                const differs = new Set(values).size > 1;
                const scores =
                  row.best && (sameDeal || !row.label.startsWith('Price'))
                    ? homes.map(row.best.of)
                    : null;
                const known = scores?.filter((s) => s !== null) ?? [];
                const top =
                  known.length > 1
                    ? row.best!.way === 'low'
                      ? Math.min(...known)
                      : Math.max(...known)
                    : null;
                return line(
                  row.label,
                  values.map((value, i) =>
                    differs && top !== null && scores![i] === top ? (
                      <span key={homes[i]!.id} className='border-b-2 border-brick'>
                        {value}
                        <span className='sr-only'> (best of these)</span>
                      </span>
                    ) : (
                      value
                    )
                  ),
                  differs
                );
              })}
              {FEATURE_KEYS.filter((f) =>
                homes.some((h) => h.features.includes(f))
              ).map((f) =>
                line(
                  FEATURES[f],
                  homes.map((h) => (h.features.includes(f) ? 'Yes' : 'No')),
                  !homes.every((h) => h.features.includes(f))
                )
              )}
              <div className={cn('grid', cols)} role='row'>
                <div
                  role='rowheader'
                  className='py-3 text-sm text-soft max-md:hidden'
                >
                  Plan
                </div>
                {homes.map((home) => (
                  <div
                    key={home.id}
                    role='cell'
                    className='py-5 pr-3 md:border-l md:border-line md:pl-4'
                  >
                    <PlanDrawing
                      plan={home.plan}
                      labels={false}
                      small
                      className='max-h-64 w-full'
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        {homes.length < config.limits.compare ? (
          <Button asChild variant='outline' className='mt-8'>
            <Link to='/homes'>Add another home</Link>
          </Button>
        ) : null}
      </div>
    </Page>
  );
}
