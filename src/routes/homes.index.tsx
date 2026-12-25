import {
  createFileRoute,
  useNavigate,
  useRouterState
} from '@tanstack/react-router';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { toast } from 'sonner';
import { config } from '~/config';
import { FULL_VIEW } from '~/data/map';
import {
  AreaField,
  BedsField,
  DealField,
  FeatureField,
  PriceFields,
  SizeField,
  TypeField,
  type Change
} from '~/components/homes/filters';
import { Facts, HomeCard } from '~/components/homes/home-card';
import { Pins } from '~/components/map/pins';
import { TownMap } from '~/components/map/town-map';
import { EmptyPlot } from '~/components/NotFound';
import { Chevron } from '~/components/site/icons';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { Button } from '~/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '~/components/ui/popover';
import { count, formatPin, formatPrice } from '~/lib/format';
import {
  inBox,
  loopFromString,
  loopToString,
  type Box
} from '~/lib/geo';
import { lastHome } from '~/lib/last-home';
import {
  activeFilters,
  parseSearch,
  parseView,
  SORTS,
  split,
  viewToString,
  type HomeSearch,
  type SortKey
} from '~/lib/search';
import { loadPlaces, loadSearch } from '~/lib/site.functions';
import { cn } from '~/lib/utils';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/homes/')({
  validateSearch: (raw: Record<string, unknown>): HomeSearch =>
    parseSearch(raw),
  loaderDeps: ({ search: { show: _, ...search } }) => search,
  loader: async ({ deps }) => {
    const [result, places] = await Promise.all([
      loadSearch({ data: deps }),
      loadPlaces()
    ]);
    return {
      result,
      places: places.map(({ slug, name }) => ({ slug, name }))
    };
  },
  // Filtering keeps the old list on screen until the new one is here.
  pendingMs: 60_000,
  head: ({ match }) => {
    const { deal } = match.search;
    const what =
      deal === 'rent'
        ? 'Homes for rent'
        : deal === 'sale'
          ? 'Homes for sale'
          : 'Homes for sale and rent';
    return seo({
      title: `${what} in ${config.city} | ${config.brand.name}`,
      description: `Every open home on one map of ${config.city}. Filter by price, bedrooms and area, or draw a loop around the streets you like.`,
      path: '/homes'
    });
  },
  component: HomesPage
});

const priceLabel = (s: HomeSearch) =>
  s.min && s.max
    ? `${formatPin(s.min)} to ${formatPin(s.max)}`
    : s.max
      ? `Up to ${formatPin(s.max)}`
      : s.min
        ? `From ${formatPin(s.min)}`
        : 'Price';

function HomesPage() {
  const search = Route.useSearch();
  const { result, places } = Route.useLoaderData();
  const navigate = useNavigate({ from: '/homes/' });
  const loading = useRouterState({
    select: (s) => s.isLoading && s.location.pathname === '/homes'
  });
  const [active, setActive] = useState<string | null>(null);
  const [scale, setScale] = useState(0.75);
  const [more, setMore] = useState(false);
  const mapMode = search.show === 'map';

  const change: Change = useCallback(
    (patch) =>
      void navigate({
        search: (old) => ({ ...old, page: undefined, ...patch }),
        replace: true,
        resetScroll: false
      }),
    [navigate]
  );

  const view = useMemo<Box>(
    () => (search.view && parseView(search.view)) || FULL_VIEW,
    [search.view]
  );
  const loop = useMemo(
    () => (search.loop ? loopFromString(search.loop) : null),
    [search.loop]
  );
  const onMove = useCallback(
    (box: Box) => change({ view: viewToString(box) }),
    [change]
  );
  const onLoop = useCallback(
    (next: { x: number; y: number }[] | null) =>
      change({ loop: next ? loopToString(next) : undefined }),
    [change]
  );

  // Switching to the map on a phone keeps the place in the list.
  const listPlace = useRef(0);
  const firstRender = useRef(true);
  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (window.innerWidth >= 992) return;
    window.scrollTo(0, mapMode ? 0 : listPlace.current);
  }, [mapMode]);
  const toggleMap = () => {
    if (!mapMode) listPlace.current = window.scrollY;
    void navigate({
      search: (old) => ({ ...old, show: mapMode ? undefined : 'map' }),
      replace: true,
      resetScroll: false
    });
  };

  // A new page of results starts at its top.
  const list = useRef<HTMLDivElement>(null);
  const page = useRef(result.page);
  useEffect(() => {
    if (page.current === result.page) return;
    page.current = result.page;
    list.current?.scrollIntoView({ block: 'start' });
  }, [result.page]);

  const filters = activeFilters(search);
  const hidden = filters.filter((f) =>
    ['size', 'type', 'features'].includes(f)
  ).length;
  const elsewhere = useMemo(() => {
    const box = search.view ? parseView(search.view) : null;
    return new Set(
      box ? result.pins.filter((p) => !inBox(p, box)).map((p) => p.id) : []
    );
  }, [result.pins, search.view]);
  const peek = mapMode ? result.pins.find((p) => p.id === active) : undefined;
  const peekHome = peek && result.homes.find((h) => h.id === peek.id);

  const clear = () =>
    void navigate({
      search: (old) => ({ sort: old.sort, show: old.show }),
      replace: true,
      resetScroll: false
    });

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast('Link to this search copied.');
    } catch {
      toast('Copy the address of this page to share the search.');
    }
  };

  return (
    <Page footer={!mapMode}>
      <h1 className='sr-only'>Homes in {config.city}</h1>
      <div className='sticky top-[65px] z-30 border-b border-line bg-chalk'>
        <div className='flex h-15 items-center gap-2 px-4 lg:px-6'>
          <DealField
            search={search}
            onChange={change}
            className='w-44 shrink-0'
          />
          <div className='hidden items-center gap-2 md:flex'>
            <FilterMenu label={priceLabel(search)} on={!!(search.min || search.max)}>
              <PriceFields search={search} onChange={change} />
            </FilterMenu>
            <FilterMenu
              label={search.beds ? `${search.beds}+ bedrooms` : 'Bedrooms'}
              on={!!search.beds}
            >
              <BedsField search={search} onChange={change} />
            </FilterMenu>
            <FilterMenu
              label={
                search.area
                  ? split(search.area).length === 1
                    ? (places.find((p) => p.slug === search.area)?.name ??
                      'Neighborhood')
                    : `${split(search.area).length} neighborhoods`
                  : 'Neighborhood'
              }
              on={!!search.area}
            >
              <AreaField
                search={search}
                onChange={change}
                places={places}
                className='grid-cols-1'
              />
            </FilterMenu>
          </div>
          <Button
            variant='quiet'
            size='sm'
            className='h-10.5'
            aria-expanded={more}
            aria-controls='all-filters'
            onClick={() => {
              setMore(!more);
              if (!more && mapMode) toggleMap();
              if (!more) window.scrollTo(0, 0);
            }}
          >
            <span className='md:hidden'>
              Filters{filters.length ? ` (${filters.length})` : ''}
            </span>
            <span className='hidden md:inline'>
              More{hidden ? ` (${hidden})` : ''}
            </span>
          </Button>
          {filters.length || search.view ? (
            <Button variant='link' size='sm' className='ml-2' onClick={clear}>
              Clear
            </Button>
          ) : null}
          <Button
            variant='link'
            size='sm'
            className='ml-auto hidden lg:inline-flex'
            onClick={share}
          >
            Copy link to this search
          </Button>
        </div>
      </div>

      <div className='lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,40rem)] 2xl:grid-cols-[minmax(0,1fr)_minmax(0,46rem)]'>
        <div
          className={cn(
            'max-lg:fixed max-lg:inset-x-0 max-lg:top-[125px] max-lg:bottom-0 max-lg:z-20 lg:sticky lg:top-[125px] lg:h-[calc(100dvh-125px)]',
            !mapMode && 'max-lg:invisible'
          )}
        >
          <TownMap
            label={`Map of ${config.city}. Arrow keys move it, plus and minus zoom.`}
            className='size-full lg:border-r lg:border-ink'
            box={view}
            onMove={onMove}
            onScale={setScale}
            loop={loop}
            onLoop={onLoop}
          >
            <Pins
              pins={result.pins}
              scale={scale}
              active={active}
              onActive={setActive}
              faded={elsewhere}
              onOpen={(pin) => lastHome.set(pin.slug)}
              peek={mapMode}
            />
          </TownMap>
          {peek ? (
            <a
              href={`/homes/${peek.slug}`}
              onClick={(event) => {
                event.preventDefault();
                lastHome.set(peek.slug);
                void navigate({
                  to: '/homes/$slug',
                  params: { slug: peek.slug }
                });
              }}
              className='absolute inset-x-3 bottom-20 z-30 flex border border-ink bg-paper lg:hidden'
            >
              {peekHome?.cover ? (
                <Photo
                  picture={peekHome.cover}
                  sizes='128px'
                  priority
                  className='h-26 w-32 shrink-0'
                />
              ) : null}
              <span className='min-w-0 px-4 py-3'>
                <span className='title-3 block truncate text-xl'>
                  {peek.title}
                </span>
                <span className='figures block font-medium'>
                  {formatPrice(peek.price, peek.deal)}
                </span>
                {peekHome ? <Facts home={peekHome} /> : null}
              </span>
            </a>
          ) : null}
        </div>

        <div
          ref={list}
          className={cn(
            'min-h-[calc(100dvh-125px)] scroll-mt-[125px] px-4 pt-5 pb-28 lg:px-6',
            mapMode && 'max-lg:hidden'
          )}
        >
          {more ? (
            <section
              id='all-filters'
              aria-label='All filters'
              className='mb-6 border-b border-ink pb-6'
            >
              <div className='grid gap-6'>
                <div className='grid gap-6 md:hidden'>
                  <PriceFields search={search} onChange={change} />
                  <div>
                    <p className='mb-2 text-sm font-medium'>
                      Bedrooms, at least
                    </p>
                    <BedsField search={search} onChange={change} />
                  </div>
                  <AreaField
                    search={search}
                    onChange={change}
                    places={places}
                  />
                </div>
                <div className='max-w-xs'>
                  <SizeField search={search} onChange={change} />
                </div>
                <TypeField search={search} onChange={change} />
                <FeatureField search={search} onChange={change} />
              </div>
              <div className='sticky bottom-0 -mx-4 mt-6 border-t border-line bg-chalk px-4 py-3 lg:static lg:mx-0 lg:border-0 lg:p-0'>
                <Button
                  className='max-lg:w-full'
                  onClick={() => {
                    setMore(false);
                    window.scrollTo(0, 0);
                  }}
                >
                  See {count(result.total, 'home')}
                </Button>
              </div>
            </section>
          ) : null}

          <div className='flex items-baseline justify-between gap-4'>
            <p className='font-medium' role='status'>
              {count(result.total, 'home')}
              <span className='font-normal text-soft'>
                {search.loop
                  ? ' inside your loop'
                  : search.view
                    ? ' in this part of the map'
                    : ` in ${config.city}`}
              </span>
            </p>
            <label className='flex items-center gap-2 text-sm'>
              <span className='sr-only'>Sort by</span>
              <select
                className='ks-select cursor-pointer appearance-none bg-transparent py-1 pr-7 [background-position:right_0.25rem_center]!'
                value={search.sort ?? 'newest'}
                onChange={(e) =>
                  change({
                    sort:
                      e.target.value === 'newest'
                        ? undefined
                        : (e.target.value as SortKey)
                  })
                }
              >
                {Object.entries(SORTS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div
            aria-busy={loading}
            className={cn(
              'transition-opacity duration-200',
              loading && 'opacity-45 delay-150'
            )}
          >
            {result.homes.length ? (
              <div className='mt-5 grid gap-x-6 gap-y-10 sm:grid-cols-2'>
                {result.homes.map((home, i) => (
                  <HomeCard
                    key={home.id}
                    home={home}
                    priority={i < 4}
                    active={active === home.id}
                    onActive={setActive}
                    sizes='(min-width: 62rem) 300px, (min-width: 40rem) 46vw, 92vw'
                  />
                ))}
              </div>
            ) : (
              <div className='mt-8'>
                <EmptyPlot className='max-w-60' />
                <h2 className='title-2 mt-6'>No home fits all of that</h2>
                {result.suggestions.length ? (
                  <>
                    <p className='mt-2 text-soft'>
                      Here is what would open it up:
                    </p>
                    <ul className='mt-5 border-t border-ink'>
                      {result.suggestions.map((s) => (
                        <li key={s.label} className='border-b border-line'>
                          <button
                            type='button'
                            onClick={() =>
                              void navigate({
                                search: { ...s.search, show: search.show },
                                replace: true,
                                resetScroll: false
                              })
                            }
                            className='flex w-full items-baseline justify-between gap-4 py-3 text-left hover:bg-moss-wash'
                          >
                            <span className='link decoration-transparent'>
                              {s.label}
                            </span>
                            <span className='shrink-0 text-moss tabular-nums'>
                              {count(s.count, 'home')}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className='mt-2 text-soft'>
                    There are no open homes at the moment. Call me and I’ll tell
                    you what is coming.
                  </p>
                )}
              </div>
            )}
            {result.pages > 1 ? (
              <nav
                aria-label='Pages of results'
                className='mt-12 flex items-center justify-between border-t border-ink pt-4 text-sm'
              >
                <Button
                  variant='outline'
                  size='sm'
                  disabled={result.page === 1}
                  onClick={() => change({ page: result.page - 1 || undefined })}
                >
                  Previous
                </Button>
                <p className='tabular-nums'>
                  Page {result.page} of {result.pages}
                </p>
                <Button
                  variant='outline'
                  size='sm'
                  disabled={result.page === result.pages}
                  onClick={() => change({ page: result.page + 1 })}
                >
                  Next
                </Button>
              </nav>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center lg:hidden',
          more && 'hidden'
        )}
      >
        <Button
          size='lg'
          className='pointer-events-auto h-12 border-ink bg-ink px-8 hover:bg-ink'
          onClick={toggleMap}
        >
          {mapMode ? `List, ${count(result.total, 'home')}` : 'Map'}
        </Button>
      </div>
    </Page>
  );
}

function FilterMenu({
  label,
  on,
  children
}: {
  label: string;
  on: boolean;
  children: React.ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant='quiet'
          size='sm'
          className={cn('h-10.5', on && 'border-moss bg-moss-wash')}
        >
          {label}
          <Chevron className='-mr-1 size-4' />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80'>
        {children}
      </PopoverContent>
    </Popover>
  );
}
