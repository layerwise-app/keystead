import { createFileRoute } from '@tanstack/react-router';
import { Guides } from '~/features/dashboard/guides';
import { demoGuides } from '~/lib/demo.functions';

export const Route = createFileRoute('/demo/guides')({
  loader: () => demoGuides(),
  component: function GuidesPage() {
    return <Guides places={Route.useLoaderData()} />;
  }
});
