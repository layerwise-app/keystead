import { createFileRoute } from '@tanstack/react-router';
import { serveShareImage } from '~/server/media';

export const Route = createFileRoute('/share-image/$slug')({
  server: {
    handlers: { GET: ({ params }) => serveShareImage(params.slug) }
  }
});
