import { auth } from '~/lib/auth';
import { config } from '~/config';

export const isOwnerEmail = (email: string) =>
  config.ownerEmails.some(
    (owner) => owner.trim().toLowerCase() === email.trim().toLowerCase()
  );

/** The signed-in owner, or null for everyone else. */
export async function getOwner(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  return session && session.user.emailVerified && isOwnerEmail(session.user.email)
    ? { id: session.user.id, email: session.user.email, name: session.user.name }
    : null;
}

/** Cookies are sent across sites for the preview, so changes check origin. */
export function isSameSite(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site) return site === 'same-origin' || site === 'none';
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}
