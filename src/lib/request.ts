import { getRequestHeader, getRequestUrl } from '@tanstack/react-start/server';
import { site } from './site';

/** Set by Cloudflare. Anything else in the request could be made up. */
export const visitor = () => ({
  address: getRequestHeader('cf-connecting-ip') ?? 'local',
  origin: site.url ? new URL(site.url).origin : getRequestUrl().origin
});
