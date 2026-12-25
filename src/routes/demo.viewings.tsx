import { createFileRoute } from '@tanstack/react-router';
import { Viewings } from '~/features/dashboard/viewings';
import { demoViewings } from '~/lib/demo.functions';

export const Route = createFileRoute('/demo/viewings')({
  loader: () => demoViewings(),
  component: function ViewingsPage() {
    return <Viewings {...Route.useLoaderData()} />;
  }
});
