import { Link, useRouter } from '@tanstack/react-router';
import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { toast } from 'sonner';
import { config } from '~/config';
import { Mark } from '~/components/site/mark';
import { signOut } from '~/lib/auth-client';
import { cn } from '~/lib/utils';

/** True in the public demo, where nothing is saved. */
const Demo = createContext(false);
export const useDemo = () => useContext(Demo);

/**
 * Runs something that changes data, says what went wrong, and reloads the
 * page's data. In the demo it stops here, before any request is made.
 */
export function useAct() {
  const demo = useDemo();
  const router = useRouter();
  return useCallback(
    async <T,>(
      work: () => Promise<T>,
      done?: string,
      { reload = true }: { reload?: boolean } = {}
    ): Promise<T | null> => {
      if (demo) {
        toast('This is a read-only demo. Nothing is saved here.');
        return null;
      }
      try {
        const result = await work();
        if (
          typeof result === 'object' &&
          result !== null &&
          'ok' in result &&
          result.ok === false
        ) {
          const { error } = result as { error?: string };
          toast(error ?? 'That didn’t work.');
          return null;
        }
        if (reload) await router.invalidate();
        if (done) toast(done);
        return result;
      } catch (error) {
        if (error instanceof Error && error.message === 'Unauthorized') {
          toast('You’ve been signed out. Sign in again to go on.');
          await router.navigate({ to: '/sign-in' });
          return null;
        }
        toast('That didn’t reach the server. Check your connection.');
        return null;
      }
    },
    [demo, router]
  );
}

const PAGES = [
  { path: '', label: 'Listings' },
  { path: '/viewings', label: 'Viewings' },
  { path: '/people', label: 'People' },
  { path: '/guides', label: 'Guides' }
] as const;

export function Shell({
  demo = false,
  children
}: {
  demo?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const base = demo ? '/demo' : '/dashboard';
  const leave = async () => {
    await signOut();
    await router.navigate({ to: '/sign-in' });
  };
  return (
    <Demo.Provider value={demo}>
      <div className='min-h-dvh text-sm lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]'>
        <header className='z-30 border-b border-line bg-chalk max-lg:sticky max-lg:top-0 lg:border-r lg:border-b-0'>
          <div className='flex flex-col lg:sticky lg:top-0 lg:h-dvh lg:p-4'>
            <div className='flex h-12 items-center justify-between px-4 lg:h-auto lg:px-2 lg:pb-6'>
              <Link
                to={demo ? '/demo' : '/dashboard'}
                className='flex items-center gap-2 font-display text-xl leading-none'
              >
                <Mark className='size-5.5' />
                {config.brand.name}
              </Link>
              <span className='flex gap-4 text-xs lg:hidden'>
                <Link to='/' className='link'>
                  View site
                </Link>
                {demo ? null : (
                  <button type='button' onClick={leave} className='link'>
                    Sign out
                  </button>
                )}
              </span>
            </div>
            <nav aria-label='Dashboard'>
              <ul className='flex overflow-x-auto px-2 max-lg:[scrollbar-width:none] lg:flex-col lg:gap-0.5 lg:px-0'>
                {PAGES.map((page) => (
                  <li key={page.label}>
                    <Link
                      to={`${base}${page.path}` as '/dashboard'}
                      activeOptions={{ exact: page.path === '' }}
                      className='block px-2.5 py-2 whitespace-nowrap text-soft transition-colors hover:text-ink max-lg:border-b-2 max-lg:border-transparent lg:py-1.5'
                      activeProps={{
                        className:
                          'text-ink! font-medium lg:bg-ink/7 max-lg:border-ink!'
                      }}
                    >
                      {page.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className='mt-auto hidden flex-col items-start gap-1.5 px-2.5 text-xs text-soft lg:flex'>
              <Link to='/' className='link'>
                View site
              </Link>
              {demo ? null : (
                <button type='button' onClick={leave} className='link'>
                  Sign out
                </button>
              )}
              <a
                href='https://layerwise.app'
                target='_blank'
                rel='noopener'
                className='mt-3'
              >
                Powered by Layerwise
              </a>
            </div>
          </div>
        </header>
        <main className='min-w-0'>
          {demo ? (
            <p className='border-b border-line bg-moss-wash px-4 py-2 text-moss-deep lg:px-8'>
              This is a demo with made-up people. Look around as much as you
              like: nothing you do here is saved.
            </p>
          ) : null}
          {children}
        </main>
      </div>
    </Demo.Provider>
  );
}

export function PageHead({
  title,
  children
}: {
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className='flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 px-4 pt-4 pb-3 lg:px-8 lg:pt-6'>
      <h1 className='mr-auto font-display text-[1.75rem] leading-tight tracking-[-0.015em]'>
        {title}
      </h1>
      {children}
    </div>
  );
}

const DOT = {
  draft: 'border border-soft',
  for_sale: 'bg-moss',
  for_rent: 'bg-moss',
  under_offer: 'bg-[#c98a1b]',
  sold: 'bg-brick',
  let: 'bg-brick'
};
export const StatusDot = ({ status }: { status: keyof typeof DOT }) => (
  <span
    aria-hidden
    className={cn('inline-block size-2 shrink-0 rounded-full', DOT[status])}
  />
);

export const Tabs = <T extends string>({
  label,
  value,
  onChange,
  options
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
}) => (
  <div role='group' aria-label={label} className='flex flex-wrap gap-1'>
    {options.map((o) => (
      <button
        key={o.value}
        type='button'
        aria-pressed={value === o.value}
        onClick={() => onChange(o.value)}
        className={cn(
          'px-2.5 py-1 transition-colors',
          value === o.value ? 'bg-ink/8 font-medium' : 'text-soft hover:text-ink'
        )}
      >
        {o.label}
        {o.count === undefined ? null : (
          <span className='ml-1.5 text-soft tabular-nums'>{o.count}</span>
        )}
      </button>
    ))}
  </div>
);
