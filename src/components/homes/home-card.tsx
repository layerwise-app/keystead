import { Link } from '@tanstack/react-router';
import { useSyncExternalStore } from 'react';
import { formatArea, formatBeds, formatPrice, STATUS_LABEL } from '~/lib/format';
import { lastHome } from '~/lib/last-home';
import type { HomeCard as Home } from '~/lib/types';
import { cn } from '~/lib/utils';
import { Photo } from '~/components/site/photo';
import { CompareButton, SaveButton } from './save-buttons';

export const useLastHome = () =>
  useSyncExternalStore(lastHome.subscribe, lastHome.get, () => null);

export const Facts = ({
  home,
  className
}: {
  home: Pick<Home, 'bedrooms' | 'area' | 'neighborhood'>;
  className?: string;
}) => (
  <p className={cn('figures text-sm text-soft', className)}>
    {[
      formatBeds(home.bedrooms),
      formatArea(home.area),
      home.neighborhood?.name
    ]
      .filter(Boolean)
      .join(', ')}
  </p>
);
export function StatusTag({ status }: { status: Home['status'] }) {
  if (status === 'for_sale' || status === 'for_rent') return null;
  return (
    <span className='bg-paper px-2 py-1 text-xs leading-none font-medium text-brick'>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function HomeCard({
  home,
  sizes,
  active = false,
  priority = false,
  onActive,
  className,
  ratio = 'aspect-3/2'
}: {
  home: Home;
  sizes: string;
  active?: boolean;
  priority?: boolean;
  onActive?: (id: string | null) => void;
  className?: string;
  ratio?: string;
}) {
  const travelling = useLastHome() === home.slug;
  return (
    <article
      data-home={home.slug}
      onPointerEnter={(e) => e.pointerType === 'mouse' && onActive?.(home.id)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onActive?.(null)}
      onFocus={() => onActive?.(home.id)}
      onBlur={() => onActive?.(null)}
      className={cn('group relative', className)}
    >
      <div className='relative'>
        {home.cover ? (
          <Photo
            picture={home.cover}
            sizes={sizes}
            priority={priority}
            className={cn('w-full', ratio, travelling && 'home-picture')}
          />
        ) : (
          <div className={cn('w-full bg-water', ratio)} />
        )}
        <div className='absolute bottom-0 left-0'>
          <StatusTag status={home.status} />
        </div>
      </div>
      <div
        className={cn(
          'border-t-3 pt-2.5 transition-colors duration-150',
          active ? 'border-brick' : 'border-transparent'
        )}
      >
        <h3 className='title-3'>
          <Link
            to='/homes/$slug'
            params={{ slug: home.slug }}
            onClick={() => lastHome.set(home.slug)}
            className='after:absolute after:inset-0'
          >
            {home.title}
          </Link>
        </h3>
        <p className='figures mt-0.5 font-medium'>
          {formatPrice(home.price, home.deal)}
        </p>
        <Facts home={home} className='mt-0.5' />
        <div className='relative z-10 mt-2 flex gap-5'>
          <SaveButton slug={home.slug} title={home.title} withLabel />
          <CompareButton slug={home.slug} />
        </div>
      </div>
    </article>
  );
}
