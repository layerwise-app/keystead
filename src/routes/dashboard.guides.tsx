import { createFileRoute } from '@tanstack/react-router';
import { Guides } from '~/features/dashboard/guides';
import { fetchGuides } from '~/lib/owner.functions';

export const Route = createFileRoute('/dashboard/guides')({
  loader: () => fetchGuides(),
  component: function GuidesPage() {
    return <Guides places={Route.useLoaderData()} />;
  }
});
