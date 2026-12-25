import { createFileRoute } from '@tanstack/react-router';
import { config } from '~/config';
import { photo } from '~/data/photos';
import { at, TownMap } from '~/components/map/town-map';
import { InquiryForm } from '~/components/site/inquiry-form';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { seo } from '~/utils/seo';

const { agent, brand, city } = config;
/** The office on the map, in map units. */
const OFFICE = { x: 350, y: 380 };

export const Route = createFileRoute('/contact')({
  head: () =>
    seo({
      title: `Contact | ${brand.name}`,
      description: `Call, write or visit ${agent.name} at ${agent.office.street}, ${city}. ${agent.officeHours}.`,
      path: '/contact'
    }),
  component: ContactPage
});

function ContactPage() {
  return (
    <Page>
      <div className='sheet grid gap-x-10 gap-y-12 pt-10 md:pt-16 lg:grid-cols-12'>
        <div className='lg:col-span-6'>
          <h1 className='display'>I pick up the phone myself</h1>
          <p className='title-1 mt-8'>
            <a className='link' href={`tel:${agent.phone.replace(/\s/g, '')}`}>
              {agent.phone}
            </a>
          </p>
          <address className='mt-8 grid gap-6 not-italic sm:grid-cols-2'>
            <p>
              {agent.office.street}
              <br />
              {agent.office.postcode} {agent.office.city}
            </p>
            <p>
              {agent.officeHours}
              <br />
              <a className='link' href={`mailto:${agent.email}`}>
                {agent.email}
              </a>
            </p>
          </address>
          <TownMap
            still
            label={`Map: ${brand.name} is on ${agent.office.street}, above the fish market`}
            box={{ x0: 230, x1: 470, y0: 300, y1: 460 }}
            className='mt-10 aspect-3/2 border border-ink'
          >
            <span className='town-map-at' style={at(OFFICE)}>
              <span className='absolute bottom-0 left-0 flex -translate-x-1/2 flex-col items-center'>
                <span className='bg-brick px-2 py-1 text-xs leading-none font-semibold whitespace-nowrap text-white'>
                  {brand.name}
                </span>
                <span className='h-4 w-px bg-brick' />
              </span>
            </span>
          </TownMap>
        </div>
        <section
          aria-labelledby='write'
          className='lg:col-span-5 lg:col-start-8'
        >
          <Photo
            picture={photo('site', 3)}
            sizes='(min-width: 62rem) 40vw, 92vw'
            className='mb-8 aspect-2/1 w-full max-lg:hidden'
          />
          <h2 id='write' className='title-2 mb-5'>
            Or write to me
          </h2>
          <InquiryForm
            kind='contact'
            submit='Send message'
            done='I answer within one working day, usually sooner.'
          />
        </section>
      </div>
    </Page>
  );
}
