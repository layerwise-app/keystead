import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { config } from '~/config';
import { Page } from '~/components/site/page';
import { Button } from '~/components/ui/button';
import { formatWallDay, formatWallTime } from '~/lib/format';
import { loadViewing } from '~/lib/site.functions';
import { addMinutes } from '~/lib/time';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/viewing/$token')({
  loader: async ({ params }) => {
    const viewing = await loadViewing({ data: params.token });
    if (!viewing) throw notFound();
    return viewing;
  },
  staleTime: 0,
  gcTime: 0,
  head: () => {
    const head = seo({
      title: `Your viewing | ${config.brand.name}`,
      noindex: true,
      image: ''
    });
    return {
      ...head,
      meta: [...head.meta, { name: 'referrer', content: 'no-referrer' }]
    };
  },
  component: ViewingPage
});

const TITLE = {
  requested: 'I’m holding this time for you',
  confirmed: 'See you there',
  declined: 'This time didn’t work out'
};
const TEXT = {
  requested:
    'I’ll confirm it myself, usually the same day. You’ll get an email, and this page will change.',
  confirmed: 'Your viewing is confirmed. I’ll meet you at the door.',
  declined: 'I’m sorry. You’re welcome to pick another time.'
};

function ViewingPage() {
  const viewing = Route.useLoaderData();
  const { token } = Route.useParams();
  const { agent, limits } = config;
  return (
    <Page>
      <div className='sheet py-14 md:py-24'>
        <h1 className='display max-w-4xl'>{TITLE[viewing.status]}</h1>
        <p className='mt-5 max-w-lg text-soft'>{TEXT[viewing.status]}</p>
        {viewing.reply ? (
          <blockquote className='lede mt-8 max-w-xl border-l-2 border-brick pl-5 whitespace-pre-line'>
            {viewing.reply}
          </blockquote>
        ) : null}
        <dl className='title-block mt-10 max-w-4xl md:grid-cols-3 md:[&>*:first-child]:border-l-0 md:[&>*:first-child]:pl-0 max-md:[&>*]:border-l-0 max-md:[&>*]:px-0 max-md:[&>*+*]:border-t'>
          <div>
            <dt className='text-sm text-soft'>When</dt>
            <dd
              className={`figures mt-1 font-medium ${viewing.status === 'declined' ? 'line-through' : ''}`}
            >
              {formatWallDay(viewing.startsAt)}
              <br />
              {formatWallTime(viewing.startsAt)} to{' '}
              {formatWallTime(addMinutes(viewing.startsAt, limits.slotMinutes))}
            </dd>
          </div>
          <div>
            <dt className='text-sm text-soft'>Where</dt>
            <dd className='mt-1 font-medium'>
              {viewing.home.title}
              <br />
              {viewing.address}
              {viewing.addressPending ? (
                <span className='block text-sm font-normal text-soft'>
                  You’ll see the exact address here once I confirm.
                </span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className='text-sm text-soft'>Running late?</dt>
            <dd className='mt-1 font-medium'>
              <a
                className='link'
                href={`tel:${agent.phone.replace(/\s/g, '')}`}
              >
                {agent.phone}
              </a>
            </dd>
          </div>
        </dl>
        <div className='mt-8 flex flex-wrap gap-3'>
          {viewing.status === 'declined' ? null : (
            <Button asChild>
              <a href={`/viewing/${token}/calendar.ics`} download='viewing.ics'>
                Add to your calendar
              </a>
            </Button>
          )}
          {viewing.home.slug ? (
            <Button
              asChild
              variant={viewing.status === 'declined' ? 'default' : 'outline'}
            >
              <Link
                to='/homes/$slug'
                params={{ slug: viewing.home.slug }}
                hash={viewing.status === 'declined' ? 'viewing' : undefined}
              >
                {viewing.status === 'declined'
                  ? 'Pick another time'
                  : 'Look at the home again'}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </Page>
  );
}
