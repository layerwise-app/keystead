import { createFileRoute, notFound } from '@tanstack/react-router';
import { config } from '~/config';
import { HomeView } from '~/components/homes/home-view';
import { loadPreview } from '~/lib/site.functions';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/preview/$token')({
  loader: async ({ params }) => {
    const home = await loadPreview({ data: params.token });
    if (!home) throw notFound();
    return home;
  },
  // Never reuse an answer: the link may have been switched off since.
  staleTime: 0,
  gcTime: 0,
  head: () => {
    const head = seo({
      title: `Private preview | ${config.brand.name}`,
      noindex: true,
      image: ''
    });
    return {
      ...head,
      // The address is the key, so it isn't passed on to other sites.
      meta: [...head.meta, { name: 'referrer', content: 'no-referrer' }]
    };
  },
  component: PreviewPage
});

function PreviewPage() {
  const home = Route.useLoaderData();
  return (
    <main>
      <p className='bg-ink px-5 py-3 text-center text-sm text-chalk'>
        A private preview from {config.agent.name}. This home isn’t public yet,
        so please don’t pass the link on.
      </p>
      <HomeView home={home} preview />
      <div className='h-24' />
    </main>
  );
}
