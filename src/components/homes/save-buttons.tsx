import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';
import { config } from '~/config';
import {
  setLists,
  toggleCompare,
  toggleSaved,
  useLists
} from '~/lib/shortlist';
import { cn } from '~/lib/utils';
import { SaveMark } from '~/components/site/icons';

export function SaveButton({
  slug,
  title,
  withLabel = false,
  className
}: {
  slug: string;
  title: string;
  withLabel?: boolean;
  className?: string;
}) {
  const on = useLists().saved.includes(slug);
  return (
    <button
      type='button'
      aria-pressed={on}
      aria-label={withLabel ? undefined : `Save ${title}`}
      onClick={() => toggleSaved(slug)}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 text-sm transition-colors',
        on ? 'text-brick' : 'text-ink hover:text-brick',
        className
      )}
    >
      <SaveMark on={on} />
      {withLabel ? (on ? 'Saved' : 'Save') : null}
    </button>
  );
}

export function CompareButton({
  slug,
  className
}: {
  slug: string;
  className?: string;
}) {
  const { compare } = useLists();
  const on = compare.includes(slug);
  return (
    <button
      type='button'
      aria-pressed={on}
      onClick={() => {
        if (!toggleCompare(slug)) {
          toast(`You can compare ${config.limits.compare} homes at a time.`, {
            action: {
              label: 'Start over',
              onClick: () => setLists({ compare: [slug] })
            }
          });
          return;
        }
        if (on) return;
        const now = [...compare, slug];
        toast(
          now.length === 1
            ? 'Added. Pick one or two more to compare.'
            : `${now.length} homes to compare.`,
          now.length > 1
            ? {
                action: (
                  <Link
                    to='/compare'
                    search={{ homes: now.join(',') }}
                    className='ml-auto shrink-0 underline underline-offset-4'
                  >
                    Compare
                  </Link>
                )
              }
            : undefined
        );
      }}
      className={cn(
        'inline-flex items-center gap-1.5 text-sm transition-colors',
        on ? 'text-brick' : 'text-ink hover:text-brick',
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-3.5 place-items-center border border-current',
          on && 'bg-current'
        )}
      />
      {on ? 'Comparing' : 'Compare'}
    </button>
  );
}
