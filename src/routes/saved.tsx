import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { config } from '~/config';
import { HomeCard } from '~/components/homes/home-card';
import { EmptyPlot } from '~/components/NotFound';
import { Page } from '~/components/site/page';
import { Button } from '~/components/ui/button';
import { count } from '~/lib/format';
import { setLists, useLists } from '~/lib/shortlist';
import { loadCards } from '~/lib/site.functions';
import { readSlugs } from '~/lib/slugs';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/saved')({
  validateSearch: (raw: Record<string, unknown>): { homes?: string } => ({
    homes: readSlugs(raw.homes, 50)
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) =>
    deps.homes ? loadCards({ data: deps.homes.split(',') }) : null,
  head: () =>
    seo({ title: `Saved homes | ${config.brand.name}`, noindex: true }),
  component: SavedPage
});

function SavedPage() {
  const shared = Route.useLoaderData();
  const { saved } = useLists();
  const mine = useQuery({
    queryKey: ['saved', saved],
    queryFn: () => loadCards({ data: saved }),
    enabled: !shared && saved.length > 0,
    placeholderData: (old) => old
  });
  const homes = shared ?? (mine.data ?? []).filter((h) => saved.includes(h.slug));
  const waiting = !shared && saved.length > 0 && !mine.data && !mine.isError;
  const copy = async () => {
    const url = `${window.location.origin}/saved?homes=${homes.map((h) => h.slug).join(',')}`;
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied. Anyone who opens it sees these homes.');
    } catch {
      toast(url);
    }
  };
  return (
    <Page>
      <div className='sheet min-h-[60vh] pt-10 md:pt-16'>
        <h1 className='title-1'>
          {shared
            ? `Someone picked ${count(homes.length, 'home')} for you`
            : 'Homes you saved'}
        </h1>
        {mine.isError ? (
          <div className='mt-6' role='alert'>
            <p className='text-soft'>Your homes didn’t load.</p>
            <Button className='mt-4' onClick={() => void mine.refetch()}>
              Try again
            </Button>
          </div>
        ) : waiting ? (
          <div
            className='mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3'
            aria-busy
            aria-label='Loading your homes'
          >
            {saved.slice(0, 6).map((slug) => (
              <div key={slug}>
                <div className='aspect-3/2 bg-water' />
                <div className='h-32' />
              </div>
            ))}
          </div>
        ) : homes.length ? (
          <>
            <div className='mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm'>
              {shared ? (
                <Button
                  size='sm'
                  onClick={() => {
                    setLists({
                      saved: [
                        ...new Set([...homes.map((h) => h.slug), ...saved])
                      ]
                    });
                    toast('Added to your own saved homes.');
                  }}
                >
                  Save them all
                </Button>
              ) : (
                <>
                  <button type='button' className='link' onClick={copy}>
                    Copy a link to this list
                  </button>
                  <span className='text-soft'>
                    Kept in this browser only, not in an account.
                  </span>
                </>
              )}
              {homes.length > 1 ? (
                <Link
                  to='/compare'
                  search={{
                    homes: homes
                      .slice(0, config.limits.compare)
                      .map((h) => h.slug)
                      .join(',')
                  }}
                  className='link'
                >
                  Compare{' '}
                  {homes.length > config.limits.compare
                    ? `the first ${config.limits.compare}`
                    : 'them'}
                </Link>
              ) : null}
            </div>
            <div className='mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3'>
              {homes.map((home, i) => (
                <HomeCard
                  key={home.id}
                  home={home}
                  priority={i < 3}
                  sizes='(min-width: 62rem) 30vw, (min-width: 40rem) 45vw, 92vw'
                />
              ))}
            </div>
          </>
        ) : (
          <div className='mt-8'>
            <EmptyPlot className='max-w-xs' />
            <p className='mt-6 max-w-md text-soft'>
              {shared
                ? 'These homes are no longer on the site.'
                : 'Nothing here yet. Press Save on a home and it waits for you here, without an account.'}
            </p>
            <Button asChild className='mt-6'>
              <Link to='/homes'>Look at the homes</Link>
            </Button>
          </div>
        )}
      </div>
    </Page>
  );
}
