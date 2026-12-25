import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { saveGuide } from '~/lib/owner.functions';
import type { Neighborhood } from '~/lib/types';
import { cn } from '~/lib/utils';
import { Cross } from '~/components/site/icons';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { compact, Text } from './fields';
import { PageHead, useAct, useDemo } from './shell';

export function Guides({ places }: { places: Neighborhood[] }) {
  const [open, setOpen] = useState(places[0]?.id);
  const place = places.find((p) => p.id === open);
  return (
    <>
      <PageHead title='Guides' />
      <div className='border-t border-line lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]'>
        <ul className='border-line max-lg:flex max-lg:overflow-x-auto max-lg:border-b lg:border-r lg:py-3'>
          {places.map((p) => (
            <li key={p.id}>
              <button
                type='button'
                aria-pressed={p.id === open}
                onClick={() => setOpen(p.id)}
                className={cn(
                  'w-full px-4 py-2 text-left whitespace-nowrap lg:px-8',
                  p.id === open ? 'bg-ink/7 font-medium' : 'text-soft hover:text-ink'
                )}
              >
                {p.name}
              </button>
            </li>
          ))}
        </ul>
        {place ? <GuideForm key={place.id} place={place} /> : null}
      </div>
    </>
  );
}

function GuideForm({ place }: { place: Neighborhood }) {
  const act = useAct();
  const demo = useDemo();
  const [value, setValue] = useState(place);
  const [body, setBody] = useState(place.body.join('\n\n'));
  const set = (next: Partial<Neighborhood>) => setValue({ ...value, ...next });
  return (
    <form
      className='max-w-3xl px-4 py-5 lg:px-8'
      onSubmit={(event) => {
        event.preventDefault();
        void act(
          () =>
            saveGuide({
              data: {
                id: place.id,
                values: { ...value, body: body.split(/\n\s*\n/) }
              }
            }),
          'Guide saved. It’s live now.'
        );
      }}
    >
      <fieldset disabled={demo} className='grid min-w-0 gap-4'>
        <Text label='Name' value={value.name} max={60} onChange={(name) => set({ name })} />
        <Text
          label='In one line'
          value={value.summary}
          max={240}
          rows={2}
          onChange={(summary) => set({ summary })}
        />
        {place.hasGuide ? (
          <>
            <Text
              label='Guide. Leave an empty line between paragraphs.'
              value={body}
              rows={12}
              max={8000}
              onChange={setBody}
            />
            <div>
              <p className='text-xs text-soft'>Facts</p>
              {value.facts.map((fact, i) => (
                <div key={i} className='mt-1.5 flex gap-2'>
                  {(['label', 'value'] as const).map((key) => (
                    <Input
                      key={key}
                      aria-label={`Fact ${i + 1}, ${key}`}
                      value={fact[key]}
                      maxLength={120}
                      className={compact}
                      onChange={(e) =>
                        set({
                          facts: value.facts.map((f, k) =>
                            k === i ? { ...f, [key]: e.target.value } : f
                          )
                        })
                      }
                    />
                  ))}
                  <button
                    type='button'
                    aria-label={`Remove fact ${i + 1}`}
                    className='grid size-9 shrink-0 place-items-center hover:text-brick'
                    onClick={() =>
                      set({ facts: value.facts.filter((_, k) => k !== i) })
                    }
                  >
                    <Cross className='size-4' />
                  </button>
                </div>
              ))}
              <Button
                variant='quiet'
                size='xs'
                className='mt-2'
                disabled={value.facts.length >= 8}
                onClick={() =>
                  set({ facts: [...value.facts, { label: '', value: '' }] })
                }
              >
                Add a fact
              </Button>
            </div>
            <Text label='Good for' value={value.goodFor} max={300} rows={2} onChange={(goodFor) => set({ goodFor })} />
            <Text label='Think twice' value={value.thinkTwice} max={300} rows={2} onChange={(thinkTwice) => set({ thinkTwice })} />
          </>
        ) : null}
        <div className='flex items-center gap-4'>
          <Button type='submit' size='sm'>
            Save guide
          </Button>
          {place.hasGuide ? (
            <Link
              to='/neighborhoods/$slug'
              params={{ slug: place.slug }}
              className='link'
            >
              View on the site
            </Link>
          ) : null}
        </div>
      </fieldset>
    </form>
  );
}
