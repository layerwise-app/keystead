import { createFileRoute } from '@tanstack/react-router';
import { Listings } from '~/features/dashboard/listings';
import { fetchListings } from '~/lib/owner.functions';

export const Route = createFileRoute('/dashboard/')({
  loader: async () => ({ rows: await fetchListings(), now: Date.now() }),
  component: function ListingsPage() {
    return <Listings {...Route.useLoaderData()} />;
  }
});
