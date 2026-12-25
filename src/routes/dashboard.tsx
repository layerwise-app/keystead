import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { config } from '~/config';
import { Shell } from '~/features/dashboard/shell';
import { getOwnerSession } from '~/lib/owner.functions';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/dashboard')({
  // Every function behind these pages checks the owner again on the server.
  beforeLoad: async () => {
    if (!(await getOwnerSession())) throw redirect({ to: '/sign-in' });
  },
  staleTime: 0,
  head: () =>
    seo({ title: `Dashboard | ${config.brand.name}`, noindex: true }),
  component: () => (
    <Shell>
      <Outlet />
    </Shell>
  )
});
