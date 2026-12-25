import { createServerFn } from '@tanstack/react-start';
import { config } from '~/config';
import {
  frontPage,
  getCards,
  getHome,
  getHomes,
  getNeighborhood,
  getPreview,
  listNeighborhoods,
  openInNeighborhood,
  searchHomes,
  similarHomes
} from '~/server/homes';
import {
  getSlots,
  requestViewing,
  sendInquiry,
  viewingByToken
} from '~/server/viewings';
import { countView } from '~/server/visitors';
import { asRecord } from './forms';
import { visitor } from './request';
import { parseSearch } from './search';

// Everything here can be called by anyone, so it only returns published homes.

const slug = (value: unknown) =>
  typeof value === 'string' ? value.slice(0, 100) : '';
const slugs = (value: unknown) =>
  (Array.isArray(value) ? value : []).map(slug).filter(Boolean);

export const loadFrontPage = createServerFn({ method: 'GET' }).handler(() =>
  frontPage()
);

export const loadSearch = createServerFn({ method: 'GET' })
  .validator((data: unknown) => parseSearch(asRecord(data)))
  .handler(({ data }) => searchHomes(data));

export const loadPlaces = createServerFn({ method: 'GET' }).handler(() =>
  listNeighborhoods()
);

export const loadHome = createServerFn({ method: 'GET' })
  .validator(slug)
  .handler(async ({ data }) => {
    const home = await getHome(data);
    if (!home) return null;
    const [similar, days, guide] = await Promise.all([
      similarHomes(home),
      getSlots(home.slug),
      home.neighborhood ? getNeighborhood(home.neighborhood.slug) : null
    ]);
    return { home, similar, days, guide };
  });

export const loadSlots = createServerFn({ method: 'GET' })
  .validator(slug)
  .handler(({ data }) => getSlots(data));

export const loadCards = createServerFn({ method: 'GET' })
  .validator(slugs)
  .handler(({ data }) => getCards(data));

export const loadComparison = createServerFn({ method: 'GET' })
  .validator(slugs)
  .handler(({ data }) => getHomes(data.slice(0, config.limits.compare)));

export const loadGuide = createServerFn({ method: 'GET' })
  .validator(slug)
  .handler(async ({ data }) => {
    const guide = await getNeighborhood(data);
    return guide ? { guide, homes: await openInNeighborhood(guide.id) } : null;
  });

export const loadPreview = createServerFn({ method: 'GET' })
  .validator(slug)
  .handler(({ data }) => getPreview(data));

export const loadViewing = createServerFn({ method: 'GET' })
  .validator(slug)
  .handler(({ data }) => viewingByToken(data));

export const submitViewing = createServerFn({ method: 'POST' })
  .validator(asRecord)
  .handler(({ data }) => requestViewing(data, visitor()));

export const submitInquiry = createServerFn({ method: 'POST' })
  .validator(asRecord)
  .handler(({ data }) => sendInquiry(data, visitor()));

export const recordView = createServerFn({ method: 'POST' })
  .validator(slug)
  .handler(async ({ data }) => {
    await countView(data, visitor().address);
  });
