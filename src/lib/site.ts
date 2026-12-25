import { createIsomorphicFn } from '@tanstack/react-start';
import { getRequestUrl } from '@tanstack/react-start/server';
import { config } from '~/config';

type Site = {
  name: string;
  description: string;
  /**
   * The address search engines should index, like `https://keystead.com`.
   * Empty uses the address each visitor opened. Set it when a custom domain is
   * connected, so the layerwise.site address isn't indexed as a copy.
   */
  url: string;
  /** Share image for pages without their own: 1200×630 in `public/`. */
  image: string;
  imageAlt: string;
  /** The `content` of Google Search Console's HTML tag, if it's used. */
  googleSiteVerification: string;
};

/** What search engines and link previews read about this site. */
export const site: Site = {
  name: config.brand.name,
  description: config.brand.description,
  url: '',
  image: '/og-image.jpg',
  imageAlt: `The harbor of ${config.city}`,
  googleSiteVerification: ''
};

/**
 * Public pages in `/sitemap.xml`. Open homes and neighborhood guides are added
 * from the database, so they follow each home's status.
 */
export const sitemapPaths: string[] = [
  '/',
  '/homes',
  '/neighborhoods',
  '/selling',
  '/about',
  '/contact'
];

const requestOrigin = createIsomorphicFn()
  .server(() => getRequestUrl().origin)
  .client(() => window.location.origin);

/** Absolute URL for a path or a `public/` file on this site. */
export function siteUrl(path = '/'): string {
  return new URL(path, site.url || requestOrigin()).toString();
}
