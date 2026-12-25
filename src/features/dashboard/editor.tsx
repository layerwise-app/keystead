import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { config } from '~/config';
import { FULL_VIEW, quarterAt } from '~/data/map';
import {
  areaUnit,
  formatPrice,
  fromDisplayArea,
  isClosed,
  STATUS_LABEL,
  toDisplayArea,
  TYPE_LABEL
} from '~/lib/format';
import { findGaps, type Gap } from '~/lib/home-input';
import {
  addPreviewLink,
  changeStatus,
  discardHome,
  endPreviewLink,
  saveHome
} from '~/lib/owner.functions';
import { refreshShareImage } from '~/lib/share-image';
import {
  ENERGY,
  FEATURE_KEYS,
  FEATURES,
  HOME_TYPES,
  type HomeInput,
  type Status
} from '~/lib/types';
import type { EditorData } from '~/server/owner';
import { cn } from '~/lib/utils';
import { locationBox } from '~/components/homes/home-view';
import { at, TownMap } from '~/components/map/town-map';
import { Cross } from '~/components/site/icons';
import { Button } from '~/components/ui/button';
import { Checkbox } from '~/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '~/components/ui/dropdown-menu';
import { Input, Select } from '~/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '~/components/ui/popover';
import { compact, Num, Row, Text } from './fields';
import { nextStatuses } from './listings';
import { PicturesSection } from './pictures-section';
import { RoomsSection } from './rooms-section';
import { StatusDot, useAct, useDemo } from './shell';

const SECTIONS = [
  ['basics', 'Basics'],
  ['text', 'Description'],
  ['address', 'Address'],
  ['facts', 'Facts'],
  ['pictures', 'Pictures'],
  ['rooms', 'Rooms and plan'],
  ['costs', 'Running costs'],
  ['nearby', 'Nearby']
] as const;

type Saving = 'saved' | 'waiting' | 'saving' | 'failed';

/** Saves a moment after the last change, one request at a time, in order. */
function useAutosave(id: string, demo: boolean) {
  const [state, setState] = useState<Saving>('saved');
  const next = useRef<HomeInput | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const running = useRef<Promise<boolean> | null>(null);
  const [hasChanges, setHasChanges] = useState<boolean | null>(null);

  const flush = useCallback(function send(): Promise<boolean> {
    clearTimeout(timer.current);
    if (running.current) return running.current.then(send);
    const input = next.current;
    if (!input) return Promise.resolve(true);
    next.current = null;
    setState('saving');
    running.current = saveHome({ data: { id, input } })
      .then((result) => {
        if (!result.ok) throw new Error(result.error);
        setHasChanges(result.value.hasChanges);
        if (!next.current) setState('saved');
        return true;
      })
      .catch(() => {
        // Keep the newest text and try again shortly.
        next.current ??= input;
        setState('failed');
        timer.current = setTimeout(() => void send(), 5000);
        return false;
      })
      .finally(() => {
        running.current = null;
      });
    return running.current;
  }, [id]);

  const queue = useCallback(
    (input: HomeInput) => {
      if (demo) return;
      next.current = input;
      setState('waiting');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 700);
    },
    [demo, flush]
  );
  /** Forgets what hasn't been sent, after going back to the public version. */
  const reset = useCallback(() => {
    clearTimeout(timer.current);
    next.current = null;
    setHasChanges(false);
    setState('saved');
  }, []);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (next.current || running.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      if (next.current) void flush();
    };
  }, [flush]);
  return { state, queue, flush, reset, hasChanges };
}

export function Editor({ data }: { data: EditorData }) {
  const demo = useDemo();
  const act = useAct();
  const router = useRouter();
  const navigate = useNavigate();
  const [home, setHome] = useState(data.input);
  const [library, setLibrary] = useState(data.library);
  const { state, queue, flush, reset, hasChanges } = useAutosave(data.id, demo);
  const latest = useRef(home);
  const [publishing, setPublishing] = useState(false);
  // Set once, so the map stays still while the pin moves.
  const [mapBox] = useState(() =>
    data.input.position ? locationBox(data.input.position) : FULL_VIEW
  );

  const update = useCallback(
    (change: (old: HomeInput) => HomeInput) => {
      const next = change(latest.current);
      latest.current = next;
      setHome(next);
      queue(next);
    },
    [queue]
  );
  const set = <K extends keyof HomeInput>(key: K) => (value: HomeInput[K]) =>
    update((old) => ({ ...old, [key]: value }));

  const live = data.status !== 'draft';
  const changed = hasChanges ?? data.hasChanges;
  const gaps = findGaps(home);
  const blocking = gaps.filter((g) => g.blocking);

  const share = async () => {
    try {
      await refreshShareImage(data.id);
    } catch {
      toast('Published. The share image didn’t upload, so links show the cover.');
    }
  };
  const publish = async (status: Status) => {
    if (demo) {
      toast('This is a read-only demo. Nothing is saved here.');
      return;
    }
    if (status !== 'draft' && blocking.length) {
      toast(blocking[0]!.message);
      document
        .getElementById(blocking[0]!.section)
        ?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setPublishing(true);
    if (await flush()) {
      const result = await act(
        () => changeStatus({ data: { id: data.id, status } }),
        undefined,
        { reload: false }
      );
      if (result?.ok) {
        const deal =
          status === 'for_rent' || status === 'let'
            ? 'rent'
            : status === 'for_sale' || status === 'sold'
              ? 'sale'
              : latest.current.deal;
        latest.current = { ...latest.current, deal };
        setHome(latest.current);
        reset();
        if (status !== 'draft') await share();
        await router.invalidate();
        toast(
          status === 'draft'
            ? 'Off the site. It’s a draft again.'
            : live && status === data.status
              ? 'Changes published.'
              : `Published: ${STATUS_LABEL[status].toLowerCase()}.`
        );
      }
    } else toast('Not saved yet, so not published. Check your connection.');
    setPublishing(false);
  };

  const openStatus: Status = home.deal === 'rent' ? 'for_rent' : 'for_sale';
  return (
    <>
      <div className='sticky top-[86px] z-20 flex min-h-13 flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-chalk px-4 py-2 lg:top-0 lg:px-8'>
        <div className='mr-auto min-w-0'>
          <h1 className='truncate font-medium'>{home.title || 'Untitled home'}</h1>
          <p className='flex items-center gap-2 text-xs text-soft'>
            <StatusDot status={data.status} />
            {STATUS_LABEL[data.status]}
            <span role='status'>
              {demo
                ? 'Read-only'
                : state === 'saved'
                  ? live && changed
                    ? 'Saved, not published yet'
                    : 'Saved'
                  : state === 'failed'
                    ? 'Not saved. Trying again…'
                    : 'Saving…'}
            </span>
          </p>
        </div>
        {demo ? null : (
          <>
            <Button
              variant='ghost'
              size='sm'
              onClick={async () => {
                if (await flush())
                  await navigate({
                    to: '/dashboard/homes/$id/preview',
                    params: { id: data.id }
                  });
              }}
            >
              Preview
            </Button>
            <PreviewLinks data={data} />
          </>
        )}
        {live ? (
          <>
            {changed ? (
              <Button
                variant='ghost'
                size='sm'
                className='max-sm:hidden'
                onClick={async () => {
                  reset();
                  const done = await act(() => discardHome({ data: data.id }));
                  if (done) window.location.reload();
                }}
              >
                Discard
              </Button>
            ) : null}
            <Button
              size='sm'
              disabled={(!changed && !data.shareStale) || publishing}
              onClick={() => publish(data.status)}
            >
              {publishing ? 'Publishing…' : 'Publish changes'}
            </Button>
          </>
        ) : (
          <Button size='sm' disabled={publishing} onClick={() => publish(openStatus)}>
            {publishing
              ? 'Publishing…'
              : `Publish ${STATUS_LABEL[openStatus].toLowerCase()}`}
          </Button>
        )}
        {live ? (
          <DropdownMenu>
            <DropdownMenuTrigger className='h-9 border border-line bg-paper px-3 hover:border-ink'>
              Status
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {nextStatuses(data.status, home.deal).map((s) => (
                <DropdownMenuItem key={s} onSelect={() => void publish(s)}>
                  Mark as {STATUS_LABEL[s].toLowerCase()}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to='/homes/$slug' params={{ slug: data.slug }}>
                  View on the site
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void publish('draft')}>
                Take off the site
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <div className='gap-10 px-4 lg:px-8 xl:grid xl:grid-cols-[minmax(0,1fr)_15rem]'>
        <fieldset disabled={demo} className='min-w-0 max-w-4xl pb-24'>
          <legend className='sr-only'>Everything about this home</legend>
          <Gaps gaps={gaps} live={live} className='mt-5 xl:hidden' />
          <Section id='basics'>
            <div className='grid gap-3 sm:grid-cols-6'>
              <Text
                label='Title'
                value={home.title}
                max={100}
                onChange={set('title')}
                className='sm:col-span-4'
              />
              <Row label='Type' className='sm:col-span-2'>
                {(id) => (
                  <Select
                    id={id}
                    className={compact}
                    value={home.type}
                    onChange={(e) =>
                      set('type')(e.target.value as HomeInput['type'])
                    }
                  >
                    {HOME_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABEL[t]}
                      </option>
                    ))}
                  </Select>
                )}
              </Row>
              <Row label='For' className='sm:col-span-2'>
                {(id) => (
                  <Select
                    id={id}
                    className={compact}
                    value={home.deal}
                    disabled={live}
                    onChange={(e) =>
                      set('deal')(e.target.value as HomeInput['deal'])
                    }
                  >
                    <option value='sale'>Sale</option>
                    <option value='rent'>Rent</option>
                  </Select>
                )}
              </Row>
              <Num
                label={home.deal === 'rent' ? 'Rent a month' : 'Price'}
                suffix={config.currency}
                value={home.price}
                onChange={(v) => set('price')(v === null ? null : Math.round(v))}
                className='sm:col-span-2'
              />
              <Text
                label='Free from'
                value={home.availableFrom}
                max={60}
                placeholder='Now, or March 15'
                onChange={set('availableFrom')}
                className='sm:col-span-2'
              />
              <label className='flex items-center gap-2 sm:col-span-6'>
                <Checkbox
                  checked={home.featured}
                  onChange={(e) => set('featured')(e.target.checked)}
                />
                Feature it on the front page (the three newest are shown)
              </label>
            </div>
          </Section>

          <Section id='text'>
            <Text
              label='In one line, for cards and search results'
              value={home.summary}
              rows={2}
              max={240}
              onChange={set('summary')}
            />
            <Text
              label='Description. Leave an empty line between paragraphs.'
              value={home.description}
              rows={11}
              max={6000}
              onChange={set('description')}
              className='mt-3'
            />
          </Section>

          <Section id='address'>
            <div className='grid gap-3 sm:grid-cols-6'>
              <Text label='Street' value={home.street} max={100} onChange={set('street')} className='sm:col-span-3' />
              <Text label='Number, apartment' value={home.number} max={60} onChange={set('number')} className='sm:col-span-2' />
              <Text label='Postcode' value={home.postcode} max={20} onChange={set('postcode')} />
              <Row label='Neighborhood' className='sm:col-span-3'>
                {(id) => (
                  <Select
                    id={id}
                    className={compact}
                    value={home.neighborhoodId ?? ''}
                    onChange={(e) =>
                      set('neighborhoodId')(e.target.value || null)
                    }
                  >
                    <option value=''>Choose one</option>
                    {data.neighborhoods.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </Select>
                )}
              </Row>
              <label className='flex h-9 items-center gap-2 self-end sm:col-span-3'>
                <Checkbox
                  checked={home.hideAddress}
                  onChange={(e) => set('hideAddress')(e.target.checked)}
                />
                Hide the exact address
              </label>
            </div>
            {home.hideAddress ? (
              <p className='mt-2 text-xs text-soft'>
                Visitors see the street and a circle that doesn’t sit on the
                house. They get the address when you confirm a viewing.
              </p>
            ) : null}
            <p className='mt-4 mb-1.5 text-xs text-soft'>
              {home.position
                ? 'Click the map to move the pin.'
                : 'Click the map to place the pin.'}
            </p>
            <TownMap
              label='Map. Click to place the pin, drag to move the map.'
              box={mapBox}
              className='aspect-3/2 border border-ink'
              onPick={
                demo
                  ? undefined
                  : (position) =>
                      update((old) => ({
                        ...old,
                        position,
                        neighborhoodId:
                          old.neighborhoodId ??
                          data.neighborhoods.find(
                            (n) => n.id === quarterAt(position)?.id
                          )?.id ??
                          null
                      }))
              }
            >
              {home.position ? (
                <span className='town-map-at' style={at(home.position)}>
                  <svg
                    viewBox='0 0 24 34'
                    className='pointer-events-none absolute w-6 -translate-x-1/2 -translate-y-full text-brick'
                    aria-hidden
                  >
                    <path d='M12 20v13' stroke='currentColor' strokeWidth='2' />
                    <path d='M2 2h20v18H2z' fill='currentColor' />
                  </svg>
                </span>
              ) : null}
            </TownMap>
            <div className='mt-2 flex gap-3'>
              {(['x', 'y'] as const).map((axis) => (
                <Num
                  key={axis}
                  label={axis === 'x' ? 'Pin, from the west' : 'Pin, from the north'}
                  value={home.position?.[axis] ?? null}
                  onChange={(v) =>
                    v !== null &&
                    set('position')({
                      x: 500,
                      y: 380,
                      ...home.position,
                      [axis]: Math.round(v)
                    })
                  }
                  className='w-36'
                />
              ))}
            </div>
          </Section>

          <Section id='facts'>
            <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
              <Num label='Bedrooms' value={home.bedrooms} onChange={set('bedrooms')} />
              <Num label='Bathrooms' value={home.bathrooms} onChange={set('bathrooms')} />
              <Num
                label='Floor area'
                suffix={areaUnit}
                value={home.area === null ? null : toDisplayArea(home.area)}
                onChange={(v) => set('area')(v === null ? null : fromDisplayArea(v))}
              />
              <Num
                label='Plot'
                suffix={areaUnit}
                value={home.plotArea === null ? null : toDisplayArea(home.plotArea)}
                onChange={(v) => set('plotArea')(v === null ? null : fromDisplayArea(v))}
              />
              <Num label='Year built' value={home.yearBuilt} onChange={set('yearBuilt')} />
              <Text label='Level' value={home.level} max={80} onChange={set('level')} />
              <Row label='Energy rating'>
                {(id) => (
                  <Select
                    id={id}
                    className={compact}
                    value={home.energy ?? ''}
                    onChange={(e) =>
                      set('energy')((e.target.value || null) as HomeInput['energy'])
                    }
                  >
                    <option value=''>Not rated yet</option>
                    {ENERGY.map((e) => (
                      <option key={e}>{e}</option>
                    ))}
                  </Select>
                )}
              </Row>
            </div>
            <div className='mt-4 grid grid-cols-2 gap-x-4 sm:grid-cols-3'>
              {FEATURE_KEYS.map((f) => (
                <label key={f} className='flex min-h-8 items-center gap-2'>
                  <Checkbox
                    checked={home.features.includes(f)}
                    onChange={(e) =>
                      set('features')(
                        e.target.checked
                          ? [...home.features, f]
                          : home.features.filter((x) => x !== f)
                      )
                    }
                  />
                  {FEATURES[f]}
                </label>
              ))}
            </div>
          </Section>

          <Section id='pictures'>
            <PicturesSection
              listingId={data.id}
              pictures={home.pictures}
              library={library}
              onLibrary={setLibrary}
              onChange={(change) =>
                update((old) => ({ ...old, pictures: change(old.pictures) }))
              }
            />
          </Section>

          <Section id='rooms'>
            <RoomsSection
              plan={home.plan}
              pictures={home.pictures}
              library={library}
              onChange={set('plan')}
            />
          </Section>

          <Section id='costs'>
            <Lines
              items={home.costs}
              empty={{ label: '', amount: 0, per: 'month' as const }}
              add='Add a cost'
              onChange={set('costs')}
            >
              {(cost, patch) => (
                <>
                  <Input
                    aria-label='What for'
                    placeholder='Heating'
                    value={cost.label}
                    maxLength={80}
                    className={cn(compact, 'min-w-0 flex-1')}
                    onChange={(e) => patch({ label: e.target.value })}
                  />
                  <Num
                    label='Amount'
                    hideLabel
                    suffix={config.currency}
                    value={cost.amount}
                    onChange={(v) => patch({ amount: v ?? 0 })}
                    className='w-28'
                  />
                  <Select
                    aria-label='How often'
                    className={cn(compact, 'w-28')}
                    value={cost.per}
                    onChange={(e) =>
                      patch({ per: e.target.value as 'month' | 'year' })
                    }
                  >
                    <option value='month'>a month</option>
                    <option value='year'>a year</option>
                  </Select>
                </>
              )}
            </Lines>
          </Section>

          <Section id='nearby'>
            <Lines
              items={home.nearby}
              empty={{ name: '', kind: '', minutes: 5 }}
              add='Add a place'
              onChange={set('nearby')}
            >
              {(place, patch) => (
                <>
                  <Input
                    aria-label='Place'
                    placeholder='Fish market'
                    value={place.name}
                    maxLength={80}
                    className={cn(compact, 'min-w-0 flex-1')}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                  <Input
                    aria-label='What it is'
                    placeholder='Shop'
                    value={place.kind}
                    maxLength={30}
                    className={cn(compact, 'w-28')}
                    onChange={(e) => patch({ kind: e.target.value })}
                  />
                  <Num
                    label='Minutes'
                    hideLabel
                    suffix='min'
                    value={place.minutes}
                    onChange={(v) => patch({ minutes: v ?? 0 })}
                    className='w-22'
                  />
                </>
              )}
            </Lines>
          </Section>
        </fieldset>

        <aside className='hidden xl:block'>
          <div className='sticky top-20 pt-3'>
            <ul>
              {SECTIONS.map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className='flex justify-between py-1 text-soft hover:text-ink'
                  >
                    {label}
                    {blocking.some((g) => g.section === id) ? (
                      <span className='text-brick'>Missing</span>
                    ) : null}
                  </a>
                </li>
              ))}
            </ul>
            <Gaps gaps={gaps} live={live} className='mt-5' />
            {live && !isClosed(data.status) ? (
              <p className='mt-5 text-xs text-soft'>
                On the site at{' '}
                {home.price ? formatPrice(home.price, home.deal) : 'no price'}
                {changed ? ' once you publish these changes' : ''}.
              </p>
            ) : null}
          </div>
        </aside>
      </div>
    </>
  );
}

function Section({ id, children }: { id: string; children: ReactNode }) {
  const label = SECTIONS.find(([key]) => key === id)![1];
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className='scroll-mt-32 border-b border-line py-7 lg:scroll-mt-14'
    >
      <h2 id={`${id}-title`} className='mb-3 text-base font-medium'>
        {label}
      </h2>
      {children}
    </section>
  );
}

function Gaps({
  gaps,
  live,
  className
}: {
  gaps: Gap[];
  live: boolean;
  className?: string;
}) {
  const must = gaps.filter((g) => g.blocking);
  const should = gaps.filter((g) => !g.blocking);
  if (!gaps.length)
    return (
      <p className={cn('text-xs text-moss', className)}>
        Every fact is filled in.
      </p>
    );
  const list = (items: Gap[]) => (
    <ul className='mt-1 grid gap-1'>
      {items.map((g) => (
        <li key={g.message}>
          <a href={`#${g.section}`} className='link decoration-transparent'>
            {g.message}
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cn('text-xs', className)}>
      {must.length ? (
        <div className='border-l-2 border-brick pl-3'>
          <p className='font-medium text-brick'>
            {live ? 'Needed before publishing changes' : 'Needed to publish'}
          </p>
          {list(must)}
        </div>
      ) : null}
      {should.length ? (
        <div className='mt-4 border-l-2 border-line pl-3 first:mt-0'>
          <p className='font-medium'>Visitors will miss</p>
          {list(should)}
        </div>
      ) : null}
    </div>
  );
}

function Lines<T extends object>({
  items,
  empty,
  add,
  onChange,
  children
}: {
  items: T[];
  empty: T;
  add: string;
  onChange: (items: T[]) => void;
  children: (item: T, patch: (next: Partial<T>) => void) => ReactNode;
}) {
  return (
    <div className='grid gap-2'>
      {items.map((item, i) => (
        <div key={i} className='flex items-center gap-2'>
          {children(item, (next) =>
            onChange(items.map((x, k) => (k === i ? { ...x, ...next } : x)))
          )}
          <button
            type='button'
            aria-label='Remove this line'
            className='grid size-7 shrink-0 place-items-center hover:text-brick'
            onClick={() => onChange(items.filter((_, k) => k !== i))}
          >
            <Cross className='size-4' />
          </button>
        </div>
      ))}
      <Button
        variant='quiet'
        size='xs'
        className='w-fit'
        disabled={items.length >= 12}
        onClick={() => onChange([...items, empty])}
      >
        {add}
      </Button>
    </div>
  );
}

/** Private links to the saved version. A link is only shown once. */
function PreviewLinks({ data }: { data: EditorData }) {
  const act = useAct();
  const [url, setUrl] = useState('');
  return (
    <Popover onOpenChange={(open) => !open && setUrl('')}>
      <PopoverTrigger asChild>
        <Button variant='ghost' size='sm'>
          Private link
        </Button>
      </PopoverTrigger>
      <PopoverContent align='end' className='w-88'>
        <p>
          Anyone with a private link sees the latest saved version, until you
          switch the link off.
        </p>
        {url ? (
          <div>
            <Input
              readOnly
              aria-label='Private link'
              value={url}
              className={compact}
              onFocus={(e) => e.target.select()}
            />
            <p className='mt-1.5 text-xs text-soft'>
              Copy it now. It isn’t stored, so it can’t be shown again.
            </p>
          </div>
        ) : null}
        <Button
          size='sm'
          onClick={async () => {
            const made = await act(() => addPreviewLink({ data: data.id }));
            if (!made?.ok) return;
            setUrl(made.value.url);
            await navigator.clipboard
              .writeText(made.value.url)
              .then(() => toast('Private link copied.'))
              .catch(() => {});
          }}
        >
          Make a private link
        </Button>
        {data.links.length ? (
          <ul className='border-t border-line'>
            {data.links.map((link) => (
              <li
                key={link.id}
                className='flex items-center justify-between border-b border-line py-2'
              >
                <span>
                  Made{' '}
                  {new Intl.DateTimeFormat(config.locale, {
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZone: config.timeZone
                  }).format(link.createdAt)}
                </span>
                <button
                  type='button'
                  className='link text-brick'
                  onClick={() =>
                    void act(
                      () => endPreviewLink({ data: link.id }),
                      'That link no longer works.'
                    )
                  }
                >
                  Switch off
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
