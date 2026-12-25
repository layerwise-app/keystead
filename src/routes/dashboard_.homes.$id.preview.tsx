import {
  createFileRoute,
  Link,
  notFound,
  redirect
} from '@tanstack/react-router';
import { HomeView } from '~/components/homes/home-view';
import { fetchPreview, getOwnerSession } from '~/lib/owner.functions';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/dashboard_/homes/$id/preview')({
  beforeLoad: async () => {
    if (!(await getOwnerSession())) throw redirect({ to: '/sign-in' });
  },
  loader: async ({ params }) => {
    const result = await fetchPreview({ data: params.id });
    if (!result.ok) throw notFound();
    return result.value;
  },
  staleTime: 0,
  head: () => seo({ title: 'Preview', noindex: true }),
  component: PreviewPage
});

function PreviewPage() {
  const home = Route.useLoaderData();
  return (
    <main>
      <p className='sticky top-0 z-40 flex justify-center gap-4 bg-ink px-5 py-3 text-sm text-chalk'>
        Preview of the latest saved version
        <Link
          to='/dashboard/homes/$id'
          params={{ id: home.id }}
          className='link'
        >
          Back to editing
        </Link>
      </p>
      <HomeView home={home} preview />
      <div className='h-24' />
    </main>
  );
}
