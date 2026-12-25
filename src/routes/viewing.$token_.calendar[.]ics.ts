import { createFileRoute } from '@tanstack/react-router';
import { siteUrl } from '~/lib/site';
import { toIcs, viewingByToken } from '~/server/viewings';

export const Route = createFileRoute('/viewing/$token_/calendar.ics')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const viewing = await viewingByToken(params.token);
        if (!viewing) return new Response('Not found', { status: 404 });
        return new Response(
          toIcs(viewing, siteUrl(`/viewing/${params.token}`)),
          {
            headers: {
              'content-type': 'text/calendar; charset=utf-8',
              'content-disposition': 'attachment; filename="viewing.ics"',
              'cache-control': 'private, no-store',
              'x-robots-tag': 'noindex'
            }
          }
        );
      }
    }
  }
});
