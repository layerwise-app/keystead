import { createFileRoute } from '@tanstack/react-router';
import { useId } from 'react';
import { config } from '~/config';
import { stories } from '~/data/stories';
import { photo } from '~/data/photos';
import { PlanDrawing } from '~/components/plan/plan-drawing';
import { Field } from '~/components/site/form';
import { InquiryForm } from '~/components/site/inquiry-form';
import { Page } from '~/components/site/page';
import { Photo } from '~/components/site/photo';
import { Select } from '~/components/ui/input';
import { loadHome } from '~/lib/site.functions';
import { TYPE_LABEL } from '~/lib/format';
import { HOME_TYPES } from '~/lib/types';
import { seo } from '~/utils/seo';

/** A home I've already sold, whose plan illustrates the page. */
const EXAMPLE = 'signal-steps';

export const Route = createFileRoute('/selling')({
  loader: async () => {
    const home = (await loadHome({ data: EXAMPLE }))?.home;
    return home ? { title: home.title, plan: home.plan } : null;
  },
  head: () =>
    seo({
      title: `Sell or let your home in ${config.city} | ${config.brand.name}`,
      description:
        'Ask for a valuation. I visit, measure and give you a price with the sales it’s based on, in writing, within three days.',
      path: '/selling'
    }),
  component: SellingPage
});

const STEPS = [
  [
    'I visit and measure',
    'It takes about 90 minutes. I draw every room, open every cupboard and write down what I find, including the things you’d rather I hadn’t.'
  ],
  [
    'You get a price, with reasons',
    'Within three days, in writing: the sales I compared yours with, what I added and what I took off. If I think you should wait, I say so.'
  ],
  [
    'I publish the faults with the charms',
    'Buyers find them anyway, usually in the last week. Listed at the start, they cost you less and nobody walks away.'
  ],
  [
    'I show it myself',
    'No open days and no assistants. You hear from me after every viewing, the same evening.'
  ]
] as const;

function SellingPage() {
  const id = useId();
  const example = Route.useLoaderData();
  return (
    <Page>
      <div className='sheet grid gap-x-10 gap-y-10 pt-10 md:pt-16 lg:grid-cols-12'>
        <div className='lg:col-span-7'>
          <h1 className='display'>A fair price, and the reasons for it</h1>
          <p className='lede mt-6 max-w-xl text-soft'>
            I take on twelve to fifteen homes a year, so yours isn’t one of
            sixty. I charge 2.4% of the sale price, or one month’s rent, and
            only when it’s done.
          </p>
          <Photo
            picture={photo(EXAMPLE, 2)}
            sizes='(min-width: 62rem) 56vw, 92vw'
            priority
            className='mt-10 aspect-3/2 w-full'
          />
        </div>
        <section
          aria-labelledby='valuation'
          id='ask'
          className='scroll-mt-24 border border-ink bg-paper p-5 sm:p-7 lg:col-span-5 lg:self-start'
        >
          <h2 id='valuation' className='title-2'>
            Ask for a valuation
          </h2>
          <p className='mt-1.5 mb-6 text-sm text-soft'>
            It’s free, and you don’t have to sell with me.
          </p>
          <InquiryForm
            kind='valuation'
            submit='Ask for a valuation'
            messageLabel='Anything I should know'
            messageOptional
            done='I’ll call within one working day to arrange a visit.'
          >
            {(errors) => (
              <>
                <Field
                  label='Address of the home'
                  name='address'
                  autoComplete='street-address'
                  errors={errors}
                />
                <div className='grid grid-cols-2 gap-4'>
                  <div>
                    <label
                      htmlFor={`${id}type`}
                      className='mb-1.5 block text-sm'
                    >
                      Type
                    </label>
                    <Select id={`${id}type`} name='homeType'>
                      {HOME_TYPES.map((t) => (
                        <option key={t}>{TYPE_LABEL[t]}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label
                      htmlFor={`${id}when`}
                      className='mb-1.5 block text-sm'
                    >
                      When
                    </label>
                    <Select id={`${id}when`} name='when'>
                      <option>Just curious</option>
                      <option>Within three months</option>
                      <option>This year</option>
                    </Select>
                  </div>
                </div>
              </>
            )}
          </InquiryForm>
        </section>
      </div>

      <section
        aria-labelledby='how'
        className='sheet mt-24 grid gap-x-10 gap-y-10 md:mt-36 lg:grid-cols-12'
      >
        <div className='lg:col-span-5'>
          <h2 id='how' className='title-1'>
            How I sell a home
          </h2>
          {example ? (
            <figure className='mt-8 max-w-md lg:sticky lg:top-24'>
              <PlanDrawing plan={example.plan} className='w-full' />
              <figcaption className='mt-3 text-sm text-soft'>
                {example.title}, as I drew it. The buyer planned the kitchen on
                this before the second viewing.
              </figcaption>
            </figure>
          ) : null}
        </div>
        <div className='lg:col-span-6 lg:col-start-7'>
          {STEPS.map(([title, text]) => (
            <div
              key={title}
              className='border-t border-ink py-7 last:border-b md:py-9'
            >
              <h3 className='title-2'>{title}</h3>
              <p className='mt-3 max-w-lg text-soft'>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby='stories' className='sheet mt-24 md:mt-36'>
        <h2 id='stories' className='title-1'>
          Six clients, in their own words
        </h2>
        <div className='mt-10 gap-x-10 md:columns-2 lg:columns-3'>
          {stories.map((story) => (
            <figure
              key={story.name}
              className='mb-10 break-inside-avoid border-t border-ink pt-5'
            >
              <blockquote className='lede'>“{story.quote}”</blockquote>
              <figcaption className='mt-4 text-sm'>
                <span className='font-medium'>{story.name}</span>
                <br />
                <span className='text-soft'>{story.what}</span>
              </figcaption>
              <p className='mt-3 text-sm text-soft'>{story.detail}</p>
            </figure>
          ))}
        </div>
      </section>
    </Page>
  );
}
