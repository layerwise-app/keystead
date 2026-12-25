import { createFileRoute } from '@tanstack/react-router';
import { getOwner } from '~/server/access';
import { servePicture } from '~/server/media';

export const Route = createFileRoute('/media/$id')({
  server: {
    handlers: {
      GET: ({ request, params }) =>
        servePicture(params.id, new URL(request.url), async () =>
          Boolean(await getOwner(request.headers))
        )
    }
  }
});
