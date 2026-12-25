import { Link } from '@tanstack/react-router';
import { Page } from './site/page';
import { Button } from './ui/button';

/** Shown for unknown addresses, and for homes that aren't public. */
export function NotFound() {
  return (
    <Page>
      <div className='sheet grid gap-10 py-16 md:grid-cols-12 md:py-28'>
        <div className='md:col-span-6'>
          <h1 className='title-1'>There’s nothing at this address</h1>
          <p className='mt-5 max-w-md text-soft'>
            The home may have been taken off the site, or the link may be
            incomplete.
          </p>
          <div className='mt-8 flex flex-wrap gap-3'>
            <Button asChild>
              <Link to='/homes'>See the homes for sale and rent</Link>
            </Button>
            <Button asChild variant='outline'>
              <Link to='/contact'>Ask me about it</Link>
            </Button>
          </div>
        </div>
        <EmptyPlot className='w-full max-w-md md:col-span-5 md:col-start-8' />
      </div>
    </Page>
  );
}

/** A surveyed plot with no house on it. */
export const EmptyPlot = ({ className }: { className?: string }) => (
  <svg viewBox='0 0 400 260' className={className} fill='none' aria-hidden>
    <path
      d='M48 60L338 32 362 214 70 232Z'
      stroke='var(--ink)'
      strokeWidth='1.2'
      strokeDasharray='14 4 2 4'
    />
    {[
      [48, 60],
      [338, 32],
      [362, 214],
      [70, 232]
    ].map(([x, y]) => (
      <circle
        key={x}
        cx={x}
        cy={y}
        r='4'
        fill='var(--chalk)'
        stroke='var(--ink)'
      />
    ))}
    <path
      d='M46 42L336 14M43 47l6-10M333 19l6-10'
      stroke='var(--brick)'
      strokeWidth='1'
    />
    <path
      d='M90 190c60-30 130-8 170-40s60-50 90-44M80 150c50-24 100-4 140-34s70-46 120-40'
      stroke='var(--line)'
      strokeWidth='1.2'
    />
  </svg>
);
