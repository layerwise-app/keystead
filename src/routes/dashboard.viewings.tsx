import { createFileRoute } from '@tanstack/react-router';
import { Viewings } from '~/features/dashboard/viewings';
import { fetchHours, fetchPeople } from '~/lib/owner.functions';
import { today } from '~/lib/time';
export const Route = createFileRoute('/dashboard/viewings')({
  loader: async () => {
    const [hours, people] = await Promise.all([fetchHours(), fetchPeople()]);
    return { ...hours, people, today: today() };
  },
  component: function ViewingsPage() {
    return <Viewings {...Route.useLoaderData()} />;
  }
});
