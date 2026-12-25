import { Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { peopleCsv } from '~/lib/csv';
import { formatShortDate, formatWallShort, formatWallTime } from '~/lib/format';
import {
  changePerson,
  createNote,
  removeNote,
  removePerson
} from '~/lib/owner.functions';
import { STAGES, type PersonRow, type Stage } from '~/lib/types';
import { cn } from '~/lib/utils';
import { Button } from '~/components/ui/button';
import { Input, Select, Textarea } from '~/components/ui/input';
import { Confirm } from './confirm';
import { compact, Row } from './fields';
import { PageHead, Tabs, useAct, useDemo } from './shell';
import { Answer } from './viewings';

export const STAGE_LABEL: Record<Stage, string> = {
  new: 'New',
  talking: 'Talking',
  viewing: 'Viewing',
  offer: 'Offer',
  closed: 'Closed'
};
const KIND = {
  viewing: 'Viewing request',
  message: 'Question',
  valuation: 'Valuation',
  contact: 'Message'
};

export function People({
  people,
  open,
  onOpen
}: {
  people: PersonRow[];
  open: string | undefined;
  onOpen: (id: string | undefined) => void;
}) {
  const demo = useDemo();
  const [stage, setStage] = useState<Stage | 'all'>('all');
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter(
      (p) =>
        (stage === 'all' || p.stage === stage) &&
        (!q ||
          `${p.name} ${p.email} ${p.home?.title ?? ''} ${p.message}`
            .toLowerCase()
            .includes(q))
    );
  }, [people, stage, query]);
  const person = people.find((p) => p.id === open);

  const save = () => {
    const url = URL.createObjectURL(
      new Blob([peopleCsv(shown)], { type: 'text/csv;charset=utf-8' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'people.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={cn(person && 'lg:grid lg:grid-cols-[minmax(0,1fr)_25rem]')}>
      <div className={cn('min-w-0', person && 'max-lg:hidden')}>
        <PageHead title='People'>
          <input
            type='search'
            aria-label='Find a person'
            placeholder='Find a person'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className='h-9 w-40 max-sm:order-last max-sm:w-full border border-line bg-paper px-3 placeholder:text-soft focus-visible:border-ink'
          />
          <Button
            variant='quiet'
            size='sm'
            onClick={save}
            disabled={!shown.length}
          >
            Export CSV
          </Button>
        </PageHead>
        <div className='px-2 pb-2 lg:px-5.5'>
          <Tabs
            label='Stage'
            value={stage}
            onChange={setStage}
            options={[
              { value: 'all', label: 'Everyone', count: people.length },
              ...STAGES.map((s) => ({
                value: s,
                label: STAGE_LABEL[s],
                count: people.filter((p) => p.stage === s).length
              }))
            ]}
          />
        </div>
        {shown.length ? (
          <ul className='border-t border-line'>
            {shown.map((p) => (
              <li key={p.id} className='border-b border-line'>
                <button
                  type='button'
                  aria-pressed={p.id === open}
                  onClick={() => onOpen(p.id === open ? undefined : p.id)}
                  className={cn(
                    'grid w-full grid-cols-[1fr_auto] gap-x-4 px-4 py-2.5 text-left transition-colors lg:px-8',
                    !person &&
                      'md:grid-cols-[12rem_minmax(0,1fr)_12rem_5rem_4rem]',
                    p.id === open ? 'bg-moss-wash' : 'hover:bg-ink/3'
                  )}
                >
                  <span className='truncate font-medium'>
                    {p.name}
                    {p.stage === 'new' ? (
                      <span className='ml-2 inline-block size-1.5 rounded-full bg-brick align-middle'>
                        <span className='sr-only'>New</span>
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'truncate text-soft max-md:order-3 max-md:col-span-2',
                      person && 'order-3 col-span-2'
                    )}
                  >
                    {KIND[p.kind]}
                    {p.home ? `, ${p.home.title}` : ''}
                    {p.message ? `: ${p.message}` : ''}
                  </span>
                  <span
                    className={cn(
                      'truncate max-md:hidden',
                      person && 'md:hidden'
                    )}
                  >
                    {p.nextStep ? (
                      <>
                        {p.nextStep}
                        {p.nextStepOn ? (
                          <span className='text-soft'>
                            , {formatWallShort(p.nextStepOn)}
                          </span>
                        ) : null}
                      </>
                    ) : p.viewing && p.viewing.status !== 'declined' ? (
                      <span className='text-soft'>
                        {formatWallShort(p.viewing.startsAt)},{' '}
                        {formatWallTime(p.viewing.startsAt)}
                      </span>
                    ) : null}
                  </span>
                  <span className={cn('max-md:hidden', person && 'md:hidden')}>
                    {STAGE_LABEL[p.stage]}
                  </span>
                  <span className='text-right text-soft tabular-nums'>
                    {formatShortDate(p.createdAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className='border-t border-line px-4 py-16 lg:px-8'>
            <p className='font-medium'>
              {people.length ? 'Nobody here' : 'Nobody has written yet'}
            </p>
            <p className='mt-1 text-soft'>
              {people.length
                ? 'Try another stage or a different name.'
                : 'Viewing requests, questions and valuations all land in this list.'}
            </p>
          </div>
        )}
      </div>
      {person ? (
        <Detail
          key={person.id}
          person={person}
          readOnly={demo}
          onClose={() => onOpen(undefined)}
        />
      ) : null}
    </div>
  );
}

function Detail({
  person,
  readOnly,
  onClose
}: {
  person: PersonRow;
  readOnly: boolean;
  onClose: () => void;
}) {
  const act = useAct();
  const demo = useDemo();
  const [note, setNote] = useState('');
  const [nextStep, setNextStep] = useState(person.nextStep);
  const [removing, setRemoving] = useState(false);
  const patch = (values: Record<string, string>) =>
    act(() => changePerson({ data: { id: person.id, values } }));
  return (
    <aside
      aria-label={person.name}
      className='border-line lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-l'
    >
      <div className='flex items-start justify-between gap-3 px-4 pt-5 lg:px-5'>
        <div className='min-w-0'>
          <h2 className='font-display text-2xl leading-tight'>{person.name}</h2>
          <p className='mt-1 truncate'>
            <a className='link' href={`mailto:${person.email}`}>
              {person.email}
            </a>
          </p>
          {person.phone ? (
            <p>
              <a className='link' href={`tel:${person.phone.replace(/\s/g, '')}`}>
                {person.phone}
              </a>
            </p>
          ) : null}
        </div>
        <Button variant='ghost' size='xs' onClick={onClose}>
          Close
        </Button>
      </div>
      <div className='grid gap-5 px-4 py-5 lg:px-5'>
        <div>
          <p className='text-xs text-soft'>
            {KIND[person.kind]}, {formatShortDate(person.createdAt)}
          </p>
          {person.home ? (
            <p className='mt-0.5'>
              <Link
                to={
                  (demo
                    ? '/demo/homes/$id'
                    : '/dashboard/homes/$id') as '/dashboard/homes/$id'
                }
                params={{ id: person.home.id }}
                className='link'
              >
                {person.home.title}
              </Link>
            </p>
          ) : null}
          {person.message ? (
            <p className='mt-2 border-l-2 border-line pl-3 whitespace-pre-line'>
              {person.message}
            </p>
          ) : null}
          {Object.entries(person.details)
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <p key={k} className='mt-1'>
                <span className='text-soft'>{k}:</span> {v}
              </p>
            ))}
          {person.emailState && person.emailState !== 'sent' ? (
            <p className='mt-2 text-brick'>
              The last email wasn’t sent ({person.emailState}). Write to them
              yourself.
            </p>
          ) : null}
        </div>
        {person.viewing ? (
          <div className='border-y border-line py-4'>
            <Answer viewing={person.viewing} name={person.name} />
          </div>
        ) : null}
        <div className='grid grid-cols-2 gap-3'>
          <Row label='Stage'>
            {(id) => (
              <Select
                id={id}
                className={compact}
                value={person.stage}
                disabled={readOnly}
                onChange={(e) => void patch({ stage: e.target.value })}
              >
                {STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_LABEL[s]}
                  </option>
                ))}
              </Select>
            )}
          </Row>
          <Row label='Next step on'>
            {(id) => (
              <Input
                id={id}
                type='date'
                className={compact}
                defaultValue={person.nextStepOn}
                readOnly={readOnly}
                onChange={(e) => void patch({ nextStepOn: e.target.value })}
              />
            )}
          </Row>
          <Row label='Next step' className='col-span-2'>
            {(id) => (
              <Input
                id={id}
                className={compact}
                placeholder='Send the survey'
                value={nextStep}
                maxLength={200}
                readOnly={readOnly}
                onChange={(e) => setNextStep(e.target.value)}
                onBlur={() =>
                  nextStep !== person.nextStep && void patch({ nextStep })
                }
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            )}
          </Row>
        </div>
        <div>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (
                await act(() =>
                  createNote({ data: { id: person.id, body: note } })
                )
              )
                setNote('');
            }}
          >
            <Row label='Notes'>
              {(id) => (
                <Textarea
                  id={id}
                  rows={2}
                  className='min-h-16'
                  placeholder='Only you can read these'
                  value={note}
                  maxLength={2000}
                  readOnly={readOnly}
                  onChange={(e) => setNote(e.target.value)}
                />
              )}
            </Row>
            <Button
              type='submit'
              variant='quiet'
              size='xs'
              className='mt-2'
              disabled={!note.trim()}
            >
              Add note
            </Button>
          </form>
          <ul className='mt-3'>
            {person.notes.map((n) => (
              <li
                key={n.id}
                className='flex justify-between gap-3 border-t border-line py-2'
              >
                <span className='min-w-0 whitespace-pre-line'>
                  <span className='text-xs text-soft'>
                    {formatShortDate(n.createdAt)}
                  </span>
                  <br />
                  {n.body}
                </span>
                {readOnly ? null : (
                  <button
                    type='button'
                    className='self-start text-xs text-soft hover:text-brick'
                    aria-label={`Delete the note “${n.body.slice(0, 30)}”`}
                    onClick={() => void act(() => removeNote({ data: n.id }))}
                  >
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
        <Button
          variant='link'
          size='xs'
          className='justify-self-start text-brick'
          onClick={() => setRemoving(true)}
        >
          Delete this person’s data
        </Button>
      </div>
      <Confirm
        open={removing}
        onClose={() => setRemoving(false)}
        title={`Delete everything about ${person.name}?`}
        text={`Every request, message, viewing and note under ${person.email} is deleted for good. A viewing they had becomes free again.`}
        action='Delete it all'
        onConfirm={async () => {
          if (
            await act(
              () => removePerson({ data: person.email }),
              `Everything about ${person.name} is deleted.`
            )
          )
            onClose();
        }}
      />
    </aside>
  );
}
