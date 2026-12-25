import type { ComponentProps } from 'react';
import { pictureSrcSet, pictureUrl } from '~/lib/pictures';
import type { Picture } from '~/lib/types';
import { cn } from '~/lib/utils';

/** A photo that always knows its size, so nothing moves when it arrives. */
export function Photo({
  picture,
  sizes,
  priority = false,
  className,
  alt = picture.alt,
  ...props
}: {
  picture: Picture;
  sizes: string;
  priority?: boolean;
} & Omit<ComponentProps<'img'>, 'src' | 'srcSet' | 'sizes'>) {
  return (
    <img
      src={pictureUrl(
        picture,
        picture.sizes.find((w) => w >= 900) ?? picture.sizes.at(-1) ?? 960
      )}
      srcSet={pictureSrcSet(picture)}
      sizes={sizes}
      width={picture.w}
      height={picture.h}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding={priority ? 'sync' : 'async'}
      draggable={false}
      className={cn('block bg-water object-cover', className)}
      {...props}
    />
  );
}
