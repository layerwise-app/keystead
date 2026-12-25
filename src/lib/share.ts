import type { Deal, PictureRef, Status } from './types';

/** Everything a home's share image shows. If this changes, it is stale. */
export const shareSignature = (home: {
  title: string;
  price: number | null;
  deal: Deal;
  status: Status;
  pictures: PictureRef[];
}) =>
  [
    home.title,
    home.price ?? '',
    home.deal,
    home.status,
    home.pictures[0]?.id ?? ''
  ].join('|');
