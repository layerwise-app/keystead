import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { People } from '~/features/dashboard/people';
import { fetchPeople } from '~/lib/owner.functions';

export const Route = createFileRoute('/dashboard/people')({
  validateSearch: (raw: Record<string, unknown>): { open?: string } => ({
    open: typeof raw.open === 'string' ? raw.open.slice(0, 80) : undefined
  }),
  loader: () => fetchPeople(),
  component: PeoplePage
});

function PeoplePage() {
  const people = Route.useLoaderData();
  const { open } = Route.useSearch();
  const navigate = useNavigate({ from: '/dashboard/people' });
  return (
    <People
      people={people}
      open={open}
      onOpen={(id) =>
        void navigate({ search: { open: id }, resetScroll: false })
      }
    />
  );
}
