import { createFileRoute, Link } from '@tanstack/react-router';
import { config } from '~/config';
import { photo } from '~/data/photos';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { Button } from '~/components/ui/button';
import { seo } from '~/utils/seo';

const { agent, brand, city } = config;

export const Route = createFileRoute('/about')({
  head: () =>
    seo({
      title: `About ${agent.name} | ${brand.name}`,
      description: `${agent.name} trained as a surveyor and has sold and let homes in ${city} since ${agent.since}.`,
      path: '/about'
    }),
  component: AboutPage
});

function AboutPage() {
  return (
    <Page>
      <div className='sheet grid gap-x-10 gap-y-10 pt-10 md:pt-16 lg:grid-cols-12'>
        <div className='lg:col-span-7'>
          <h1 className='display'>I was a surveyor first</h1>
          <div className='prose-ks lede mt-8'>
            <p>
              I spent nine years measuring other people’s buildings for the
              Port Authority. You learn that a tape measure settles most
              arguments, and that nobody minds bad news if it comes early and
              with a number on it.
            </p>
          </div>
          <div className='prose-ks mt-8'>
            <p>
              In {agent.since} I opened {brand.name} on Chandlers Stair, in what
              used to be the ticket office for the ferry. It’s still one room,
              one desk and me. I take on as many homes as I can show properly,
              which turns out to be about fifteen a year.
            </p>
            <p>
              I measure each one with a laser and draw it by hand at 1 to 50.
              Then I live with the drawing for a day before I write anything. It
              shows me what the photos won’t: the bedroom that gets sun at
              breakfast, the corridor that eats six square meters, the wall you
              could take out.
            </p>
            <p>
              I work for whoever hired me, and I tell the other side the truth.
              In a town this size those are the same thing in the end.
            </p>
          </div>
          <div className='mt-10 flex flex-wrap gap-3'>
            <Button asChild>
              <Link to='/contact'>Write to me</Link>
            </Button>
            <Button asChild variant='outline'>
              <Link to='/selling'>How I sell a home</Link>
            </Button>
          </div>
        </div>
        <figure className='lg:col-span-5'>
          <Photo
            picture={photo('site', 2)}
            sizes='(min-width: 62rem) 40vw, 92vw'
            priority
            className='aspect-4/5 w-full'
          />
          <figcaption className='mt-3 text-sm text-soft'>
            On the ninth floor of the Exchange Tower, checking the view I was
            about to promise someone.
          </figcaption>
        </figure>
      </div>
      <figure className='mt-20 md:mt-32'>
        <Photo
          picture={photo('site', 1)}
          sizes='100vw'
          className='h-[min(56vw,70dvh)] w-full'
        />
        <figcaption className='sheet mt-3 text-sm text-soft'>
          The harbor from the end of the slip, on the way to work.
        </figcaption>
      </figure>
      <dl className='sheet mt-16'>
        <div className='title-block md:grid-cols-4 md:[&>*:first-child]:border-l-0 md:[&>*:first-child]:pl-0 max-md:[&>*]:border-l-0 max-md:[&>*]:px-0 max-md:[&>*+*]:border-t'>
          {(
            [
              ['License', agent.license],
              ['Office', `${agent.office.street}, ${agent.office.postcode}`],
              ['Hours', agent.officeHours],
              ['Homes a year', 'Twelve to fifteen']
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className='text-sm text-soft'>{label}</dt>
              <dd className='mt-0.5 font-medium'>{value}</dd>
            </div>
          ))}
        </div>
      </dl>
    </Page>
  );
}
