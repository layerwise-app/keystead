import { Link, useNavigate } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { count, formatPrice, isClosed, STATUS_LABEL } from '~/lib/format';
import { changeStatus, createHome, removeHome } from '~/lib/owner.functions';
import { refreshShareImage } from '~/lib/share-image';
import type { ListingRow, Status } from '~/lib/types';
import { Photo } from '~/components/site/photo';
import { Button } from '~/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '~/components/ui/dropdown-menu';
import { Confirm } from './confirm';
import { PageHead, StatusDot, Tabs, useAct, useDemo } from './shell';

const DAY = 86_400_000;
export const daysListed = (row: ListingRow, now: number) =>
  row.publishedAt === null || row.status === 'draft'
    ? null
    : Math.max(
        0,
        Math.floor(
          ((isClosed(row.status) && row.closedAt ? row.closedAt : now) -
            row.publishedAt) /
            DAY
        )
      );

/** Where a home can go from here. */
export const nextStatuses = (status: Status, deal: 'sale' | 'rent') =>
  (deal === 'rent'
    ? (['for_rent', 'under_offer', 'let'] as const)
    : (['for_sale', 'under_offer', 'sold'] as const)
  ).filter((s) => s !== status);

type SortKey = 'title' | 'price' | 'days' | 'views' | 'requests';

type Tab = 'open' | 'draft' | 'closed' | 'all';
const inTab = (row: ListingRow, t: Tab) =>
    t === 'all' ||
    (t === 'draft'
      ? row.status === 'draft'
      : t === 'closed'
        ? isClosed(row.status)
        : row.status !== 'draft' && !isClosed(row.status));

export function Listings({ rows, now }: { rows: ListingRow[]; now: number }) {
  const demo = useDemo();
  const act = useAct();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('open');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; down: boolean } | null>(null);
  const [removing, setRemoving] = useState<ListingRow | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (q || inTab(r, tab)) &&
        (!q || `${r.title} ${r.neighborhood}`.toLowerCase().includes(q))
    );
    if (!sort) return list;
    const value = (r: ListingRow) =>
      sort.key === 'title'
        ? r.title.toLowerCase()
        : sort.key === 'days'
          ? (daysListed(r, now) ?? -1)
          : (r[sort.key] ?? -1);
    return [...list].sort((a, b) => {
      const x = value(a);
      const y = value(b);
      return (x < y ? -1 : x > y ? 1 : 0) * (sort.down ? -1 : 1);
    });
  }, [rows, tab, query, sort, now]);

  const add = async () => {
    const made = await act(() => createHome(), undefined, { reload: false });
    if (made)
      await navigate({ to: '/dashboard/homes/$id', params: { id: made.id } });
  };
  const head = (key: SortKey, label: string, className = '') => (
    <th
      scope='col'
      className={`py-2 font-normal ${className}`}
      aria-sort={
        sort?.key === key ? (sort.down ? 'descending' : 'ascending') : undefined
      }
    >
      <button
        type='button'
        className='text-soft hover:text-ink'
        onClick={() =>
          setSort((s) =>
            s?.key === key
              ? s.down
                ? { key, down: false }
                : null
              : { key, down: key !== 'title' }
          )
        }
      >
        {label}
        {sort?.key === key ? (sort.down ? ' ↓' : ' ↑') : ''}
      </button>
    </th>
  );

  return (
    <>
      <PageHead title='Listings'>
        <input
          type='search'
          aria-label='Find a listing'
          placeholder='Find a listing'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className='h-9 w-44 max-sm:order-last max-sm:w-full border border-line bg-paper px-3 placeholder:text-soft focus-visible:border-ink'
        />
        <Button size='sm' onClick={add}>
          Add a home
        </Button>
      </PageHead>
      <div className='px-2 pb-2 lg:px-5.5'>
        <Tabs
          label='Show'
          value={tab}
          onChange={setTab}
          options={(
            [
              ['open', 'Open'],
              ['draft', 'Drafts'],
              ['closed', 'Sold and let'],
              ['all', 'All']
            ] as const
          ).map(([value, label]) => ({
            value,
            label,
            count: rows.filter((r) => inTab(r, value)).length
          }))}
        />
      </div>
      {shown.length ? (
        <table className='w-full border-t border-line text-left tabular-nums'>
          <thead className='text-xs max-md:sr-only'>
            <tr className='border-b border-line'>
              {head('title', 'Home', 'pl-4 lg:pl-8')}
              <th scope='col' className='py-2 font-normal text-soft'>
                Status
              </th>
              {head('price', 'Price', 'text-right')}
              {head('days', 'Days listed', 'text-right')}
              {head('views', 'Views', 'text-right')}
              {head('requests', 'Requests', 'text-right')}
              <th className='w-14 lg:w-18'>
                <span className='sr-only'>Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr
                key={row.id}
                className='relative border-b border-line transition-colors hover:bg-ink/3 max-md:grid max-md:grid-cols-[1fr_auto] max-md:py-3'
              >
                <td className='py-2 pr-4 pl-4 max-md:py-0 lg:pl-8'>
                  <div className='flex items-center gap-3'>
                    {row.cover ? (
                      <Photo
                        picture={row.cover}
                        sizes='60px'
                        alt=''
                        className='h-10 w-15 shrink-0'
                      />
                    ) : (
                      <span className='h-10 w-15 shrink-0 border border-dashed border-line' />
                    )}
                    <div className='min-w-0'>
                      <Link
                        to={
                          (demo
                            ? '/demo/homes/$id'
                            : '/dashboard/homes/$id') as '/dashboard/homes/$id'
                        }
                        params={{ id: row.id }}
                        className='font-medium after:absolute after:inset-0'
                      >
                        {row.title}
                      </Link>
                      <p className='text-xs text-soft'>
                        {row.neighborhood || 'No neighborhood yet'}
                        {row.hasChanges ? (
                          <span className='text-brick'>
                            , unpublished changes
                          </span>
                        ) : null}
                      </p>
                      <p className='mt-1 text-xs text-soft md:hidden'>
                        {STATUS_LABEL[row.status]}
                        {row.price ? `, ${formatPrice(row.price, row.deal)}` : ''}
                        <br />
                        {count(row.views, 'view')}, {count(row.requests, 'request')}
                      </p>
                    </div>
                  </div>
                </td>
                <td className='py-2 whitespace-nowrap max-md:hidden'>
                  <span className='inline-flex items-center gap-2'>
                    <StatusDot status={row.status} />
                    {STATUS_LABEL[row.status]}
                  </span>
                </td>
                <td className='py-2 text-right max-md:hidden'>
                  {row.price ? formatPrice(row.price, row.deal) : 'Not set'}
                </td>
                <td className='py-2 text-right text-soft max-md:hidden'>
                  {daysListed(row, now) ?? ''}
                </td>
                <td className='py-2 text-right max-md:hidden'>
                  {row.status === 'draft' ? '' : row.views}
                </td>
                <td className='py-2 text-right max-md:hidden'>
                  {row.status === 'draft' ? '' : row.requests}
                </td>
                <td className='py-2 pr-3 text-right lg:pr-7'>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`Actions for ${row.title}`}
                      className='relative z-10 size-8 text-soft hover:bg-ink/7 hover:text-ink'
                    >
                      <span aria-hidden className='tracking-wider'>
                        ···
                      </span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {row.status !== 'draft' ? (
                        <>
                          <DropdownMenuItem asChild>
                            <Link to='/homes/$slug' params={{ slug: row.slug }}>
                              View on the site
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                        </>
                      ) : null}
                      {row.status === 'draft'
                        ? null
                        : nextStatuses(row.status, row.deal).map((s) => (
                            <DropdownMenuItem
                              key={s}
                              onSelect={() =>
                                void act(
                                  () =>
                                    changeStatus({
                                      data: { id: row.id, status: s }
                                    }),
                                  `${row.title}: ${STATUS_LABEL[s].toLowerCase()}.`
                                ).then(
                                  // Until it is drawn, links show the cover photo.
                                  (done) =>
                                    done &&
                                    refreshShareImage(row.id).catch(() => {})
                                )
                              }
                            >
                              Mark as {STATUS_LABEL[s].toLowerCase()}
                            </DropdownMenuItem>
                          ))}
                      {row.status === 'draft' ? (
                        <DropdownMenuItem
                          destructive
                          onSelect={() => setRemoving(row)}
                        >
                          Delete this draft
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onSelect={() =>
                            void act(
                              () =>
                                changeStatus({
                                  data: { id: row.id, status: 'draft' }
                                }),
                              `${row.title} is off the site.`
                            )
                          }
                        >
                          Take off the site
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className='border-t border-line px-4 py-16 lg:px-8'>
          <p className='font-medium'>
            {query
              ? `Nothing called “${query}”`
              : tab === 'draft'
                ? 'No drafts'
                : 'No homes here'}
          </p>
          <p className='mt-1 text-soft'>
            {tab === 'draft' && !query
              ? 'A new home starts as a draft. Nobody sees it until you publish.'
              : 'Try another tab, or add a home.'}
          </p>
        </div>
      )}
      <Confirm
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={`Delete “${removing?.title}”?`}
        text='The draft and its uploaded pictures are deleted. This can’t be undone.'
        action='Delete the draft'
        onConfirm={() =>
          removing &&
          act(() => removeHome({ data: removing.id }), 'Draft deleted.')
        }
      />
    </>
  );
}
