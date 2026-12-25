import { createFileRoute } from '@tanstack/react-router';
import { Listings } from '~/features/dashboard/listings';
import { demoListings } from '~/lib/demo.functions';

export const Route = createFileRoute('/demo/')({
  loader: () => demoListings(),
  component: function ListingsPage() {
    return <Listings {...Route.useLoaderData()} />;
  }
});
