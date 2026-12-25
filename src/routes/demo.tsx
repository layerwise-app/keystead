import { createFileRoute, notFound, Outlet } from '@tanstack/react-router';
import { config } from '~/config';
import { Shell } from '~/features/dashboard/shell';
import { seo } from '~/utils/seo';

/** The dashboard with sample data, for anyone. Turn it off in the config. */
export const Route = createFileRoute('/demo')({
  beforeLoad: () => {
    if (!config.demo.enabled) throw notFound();
  },
  head: () => seo({ title: `Demo | ${config.brand.name}`, noindex: true }),
  component: () => (
    <Shell demo>
      <Outlet />
    </Shell>
  )
});
