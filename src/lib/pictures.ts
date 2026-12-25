import type { Picture } from './types';

/** Repo photos are static files; uploaded ones go through /media. */
export const pictureUrl = (p: Pick<Picture, 'src'>, width: number) =>
  p.src.startsWith('/photos/')
    ? `${p.src}-${width}.webp`
    : `${p.src}${p.src.includes('?') ? '&' : '?'}w=${width}`;

export const pictureSrcSet = (p: Pick<Picture, 'src' | 'sizes'>) =>
  p.sizes.map((w) => `${pictureUrl(p, w)} ${w}w`).join(', ');

export const largest = (p: Picture) => p.sizes[p.sizes.length - 1] ?? p.w;
