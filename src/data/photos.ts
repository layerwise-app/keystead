import type { Picture } from '~/lib/types';
import { PHOTO_TEXT } from './photo-text';

export const PHOTO_WIDTHS = [480, 960, 1600];

/** A photo that ships in `public/photos`, by set and number. */
export function photo(set: string, n: number): Picture {
  const text = PHOTO_TEXT[set]?.[n - 1];
  if (!text) throw new Error(`No text for photo ${set}-${n}`);
  return {
    id: `${set}-${n}`,
    alt: text[0],
    caption: text[1],
    w: 1600,
    h: 1067,
    src: `/photos/${set}-${n}`,
    sizes: PHOTO_WIDTHS
  };
}

export const photoSet = (set: string) =>
  (PHOTO_TEXT[set] ?? []).map((_, i) => photo(set, i + 1));
