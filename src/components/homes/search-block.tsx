import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useId, useState } from 'react';
import { count, formatMoney } from '~/lib/format';
import type { HomeSearch } from '~/lib/search';
import { loadSearch } from '~/lib/site.functions';
import { Button } from '~/components/ui/button';

const SALE = [200, 300, 400, 500, 650, 800, 1000, 1500].map((n) => n * 1000);
const RENT = [800, 1000, 1250, 1500, 2000];

/** The search, set out like the title block at the foot of a drawing. */
export function SearchBlock({
  places,
  total
}: {
  places: { slug: string; name: string }[];
  total: number;
}) {
  const id = useId();
  const navigate = useNavigate();
  const [search, setSearch] = useState<HomeSearch>({});
  const found = useQuery({
    queryKey: ['count', search],
    queryFn: async () => (await loadSearch({ data: search })).total,
    initialData: Object.keys(search).length ? undefined : total,
    placeholderData: keepPreviousData,
    staleTime: 60_000
  });
  const n = found.data ?? total;
  const patch = (next: Partial<HomeSearch>) =>
    setSearch((old) =>
      Object.fromEntries(
        Object.entries({ ...old, ...next }).filter(([, v]) => v !== undefined)
      )
    );
  const cell =
    'relative border-line max-md:border-t md:border-l md:first:border-l-0 max-md:first:border-t-0';
  const label =
    'pointer-events-none absolute top-3 left-4 text-xs text-soft md:left-5';
  const select =
    'ks-select h-18 w-full cursor-pointer appearance-none bg-transparent pt-5 pr-9 pl-4 text-base font-medium transition-colors hover:bg-moss-wash focus-visible:-outline-offset-2 md:pl-5';
  return (
    <form
      role='search'
      aria-label='Find a home'
      className='grid border border-ink bg-paper md:grid-cols-[1fr_1.1fr_1fr_1.3fr_auto]'
      onSubmit={(event) => {
        event.preventDefault();
        void navigate({ to: '/homes', search });
      }}
    >
      <div className={cell}>
        <label htmlFor={`${id}deal`} className={label}>
          I want to
        </label>
        <select
          id={`${id}deal`}
          className={select}
          value={search.deal ?? ''}
          onChange={(e) =>
            patch({
              deal: (e.target.value || undefined) as HomeSearch['deal'],
              max: undefined
            })
          }
        >
          <option value=''>Buy or rent</option>
          <option value='sale'>Buy</option>
          <option value='rent'>Rent</option>
        </select>
      </div>
      <div className={cell}>
        <label htmlFor={`${id}max`} className={label}>
          {search.deal === 'rent' ? 'For up to, a month' : 'For up to'}
        </label>
        <select
          id={`${id}max`}
          className={select}
          value={search.max ?? ''}
          onChange={(e) =>
            patch({
              max: Number(e.target.value) || undefined,
              // Without this, "up to 300,000" would also match every rental.
              deal: search.deal ?? (e.target.value ? 'sale' : undefined)
            })
          }
        >
          <option value=''>Any price</option>
          {(search.deal === 'rent' ? RENT : SALE).map((v) => (
            <option key={v} value={v}>
              {formatMoney(v)}
            </option>
          ))}
        </select>
      </div>
      <div className={cell}>
        <label htmlFor={`${id}beds`} className={label}>
          Bedrooms
        </label>
        <select
          id={`${id}beds`}
          className={select}
          value={search.beds ?? ''}
          onChange={(e) =>
            patch({ beds: Number(e.target.value) || undefined })
          }
        >
          <option value=''>Any number</option>
          {[1, 2, 3, 4].map((v) => (
            <option key={v} value={v}>
              {v} or more
            </option>
          ))}
        </select>
      </div>
      <div className={cell}>
        <label htmlFor={`${id}area`} className={label}>
          In
        </label>
        <select
          id={`${id}area`}
          className={select}
          value={search.area ?? ''}
          onChange={(e) => patch({ area: e.target.value || undefined })}
        >
          <option value=''>Every neighborhood</option>
          {places.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <Button type='submit' className='h-18 min-w-44 border-0 text-base'>
        <span aria-live='polite'>
          {n ? `Show ${count(n, 'home')}` : 'See what comes close'}
        </span>
      </Button>
    </form>
  );
}
