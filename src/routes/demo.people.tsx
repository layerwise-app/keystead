import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { People } from '~/features/dashboard/people';
import { demoPeople } from '~/lib/demo.functions';

export const Route = createFileRoute('/demo/people')({
  validateSearch: (raw: Record<string, unknown>): { open?: string } => ({
    open: typeof raw.open === 'string' ? raw.open.slice(0, 80) : undefined
  }),
  loader: () => demoPeople(),
  component: PeoplePage
});

function PeoplePage() {
  const people = Route.useLoaderData();
  const { open } = Route.useSearch();
  const navigate = useNavigate({ from: '/demo/people' });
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
