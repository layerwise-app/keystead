import { Link } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { config } from '~/config';
import {
  formatWall,
  formatWallDay,
  formatWallShort,
  formatWallTime
} from '~/lib/format';
import {
  createDayOff,
  deleteDayOff,
  replyToViewing,
  saveWeek
} from '~/lib/owner.functions';
import type { DayOff, Hours, PersonRow } from '~/lib/types';
import { cn } from '~/lib/utils';
import { Cross } from '~/components/site/icons';
import { Button } from '~/components/ui/button';
import { Input, Select, Textarea } from '~/components/ui/input';
import { compact, Row } from './fields';
import { PageHead, useAct, useDemo } from './shell';

const STATUS = {
  requested: 'Waiting for you',
  confirmed: 'Confirmed',
  declined: 'Declined'
};
const HALF_HOURS = Array.from(
  { length: 32 },
  (_, i) =>
    `${String(7 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`
);

/** Confirm, move or decline, with an optional line for the visitor. */
export function Answer({
  viewing,
  name
}: {
  viewing: NonNullable<PersonRow['viewing']>;
  name: string;
}) {
  const act = useAct();
  const [mode, setMode] = useState<'move' | 'decline' | null>(null);
  const [reply, setReply] = useState('');
  const [date, setDate] = useState(viewing.startsAt.slice(0, 10));
  const [time, setTime] = useState(viewing.startsAt.slice(11));
  const [busy, setBusy] = useState(false);
  const send = async (action: 'confirm' | 'move' | 'decline') => {
    setBusy(true);
    const done = await act(
      () =>
        replyToViewing({
          data: {
            id: viewing.id,
            action,
            reply,
            startsAt: action === 'move' ? `${date}T${time}` : undefined
          }
        }),
      undefined,
      { reload: true }
    );
    setBusy(false);
    if (done?.ok) {
      setMode(null);
      setReply('');
      const { toast } = await import('sonner');
      toast(
        done.email === 'sent'
          ? `${name} has been told by email.`
          : `Saved, but the email wasn’t sent (${done.email}). Please call ${name}.`
      );
    }
  };
  return (
    <div>
      <p className='font-medium'>{formatWall(viewing.startsAt)}</p>
      <p
        className={cn(
          'text-xs',
          viewing.status === 'requested' ? 'text-brick' : 'text-soft'
        )}
      >
        {STATUS[viewing.status]}
      </p>
      {viewing.reply ? (
        <p className='mt-2 border-l-2 border-line pl-3 text-soft'>
          You wrote: {viewing.reply}
        </p>
      ) : null}
      {mode ? (
        <div className='mt-3 grid gap-3'>
          {mode === 'move' ? (
            <div className='grid grid-cols-2 gap-3'>
              <Row label='New day'>
                {(id) => (
                  <Input
                    id={id}
                    type='date'
                    className={compact}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                )}
              </Row>
              <Row label='New time'>
                {(id) => (
                  <Select
                    id={id}
                    className={compact}
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  >
                    {HALF_HOURS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </Select>
                )}
              </Row>
            </div>
          ) : null}
          <Row label={`A line for ${name.split(' ')[0]} (optional)`}>
            {(id) => (
              <Textarea
                id={id}
                rows={2}
                className='min-h-16'
                maxLength={1000}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
              />
            )}
          </Row>
          <div className='flex gap-2'>
            <Button
              size='xs'
              variant={mode === 'decline' ? 'destructive' : 'default'}
              disabled={busy || (mode === 'move' && !date)}
              onClick={() => void send(mode)}
            >
              {mode === 'move' ? 'Move and tell them' : 'Decline and tell them'}
            </Button>
            <Button size='xs' variant='ghost' onClick={() => setMode(null)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className='mt-3 flex flex-wrap gap-2'>
          {viewing.status !== 'confirmed' ? (
            <Button size='xs' disabled={busy} onClick={() => void send('confirm')}>
              Confirm
            </Button>
          ) : null}
          <Button size='xs' variant='quiet' onClick={() => setMode('move')}>
            Move
          </Button>
          {viewing.status !== 'declined' ? (
            <Button size='xs' variant='quiet' onClick={() => setMode('decline')}>
              Decline
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}

type Range = Pick<Hours, 'weekday' | 'from' | 'to'>;
const WEEK = [1, 2, 3, 4, 5, 6, 0];
// January 4, 2026 is a Sunday.
const dayName = (weekday: number) =>
  formatWallDay(`2026-01-${String(4 + weekday).padStart(2, '0')}`).split(',')[0]!;

export function Viewings({
  people,
  hours,
  daysOff,
  homes,
  today
}: {
  people: PersonRow[];
  hours: Hours[];
  daysOff: DayOff[];
  homes: { id: string; title: string }[];
  today: string;
}) {
  const demo = useDemo();
  const [past, setPast] = useState(false);
  const all = useMemo(
    () =>
      people
        .filter((p) => p.viewing)
        .sort((a, b) =>
          a.viewing!.startsAt.localeCompare(b.viewing!.startsAt)
        ),
    [people]
  );
  const coming = all.filter(
    (p) => p.viewing!.startsAt >= today && p.viewing!.status !== 'declined'
  );
  const shown = past
    ? all.filter((p) => !coming.includes(p)).reverse()
    : coming;
  const days = [...new Set(shown.map((p) => p.viewing!.startsAt.slice(0, 10)))];
  return (
    <>
      <PageHead title='Viewings'>
        <div className='flex gap-1'>
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type='button'
              aria-pressed={past === value}
              onClick={() => setPast(value)}
              className={cn(
                'px-2.5 py-1',
                past === value ? 'bg-ink/8 font-medium' : 'text-soft'
              )}
            >
              {value ? 'Past and declined' : 'Coming up'}
            </button>
          ))}
        </div>
      </PageHead>
      <div className='grid border-t border-line xl:min-h-[calc(100dvh-4.5rem)] xl:grid-cols-[minmax(0,1fr)_26rem]'>
        <div className='min-w-0'>
          {days.length ? (
            days.map((day) => (
              <section key={day}>
                <h2 className='border-b border-line bg-ink/3 px-4 py-1.5 text-xs text-soft lg:px-8'>
                  {day === today ? 'Today, ' : ''}
                  {formatWallDay(day)}
                </h2>
                <ul>
                  {shown
                    .filter((p) => p.viewing!.startsAt.startsWith(day))
                    .map((p) => (
                      <li
                        key={p.id}
                        className='grid gap-x-6 gap-y-3 border-b border-line px-4 py-4 sm:grid-cols-[minmax(0,1fr)_17rem] lg:px-8'
                      >
                        <div className='min-w-0'>
                          <p>
                            <span className='mr-3 font-medium tabular-nums'>
                              {formatWallTime(p.viewing!.startsAt)}
                            </span>
                            <Link
                              to={(demo ? '/demo/people' : '/dashboard/people') as '/dashboard/people'}
                              search={{ open: p.id }}
                              className='link font-medium'
                            >
                              {p.name}
                            </Link>
                          </p>
                          <p className='mt-0.5 text-soft'>
                            {p.home?.title ?? 'A home you deleted'}
                            {p.phone ? `, ${p.phone}` : ''}
                          </p>
                          {p.message ? (
                            <p className='mt-1.5'>{p.message}</p>
                          ) : null}
                        </div>
                        <Answer viewing={p.viewing!} name={p.name} />
                      </li>
                    ))}
                </ul>
              </section>
            ))
          ) : (
            <div className='px-4 py-16 lg:px-8'>
              <p className='font-medium'>
                {past ? 'No past viewings' : 'No viewings coming up'}
              </p>
              <p className='mt-1 text-soft'>
                {past
                  ? 'They collect here once they’re over.'
                  : 'Visitors can pick any open time from the hours you set.'}
              </p>
            </div>
          )}
        </div>
        <HoursEditor hours={hours} daysOff={daysOff} homes={homes} today={today} />
      </div>
    </>
  );
}

function HoursEditor({
  hours,
  daysOff,
  homes,
  today
}: {
  hours: Hours[];
  daysOff: DayOff[];
  homes: { id: string; title: string }[];
  today: string;
}) {
  const act = useAct();
  const [home, setHome] = useState<string | null>(null);
  const own = hours.filter((h) => h.listingId === home);
  const general = hours.filter((h) => h.listingId === null);
  const [draft, setDraft] = useState<Range[] | null>(null);
  const rows: Range[] = draft ?? (own.length ? own : general);
  const inherits = home !== null && !own.length && draft === null;
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const edit = (next: Range[]) =>
    setDraft(next.map(({ weekday, from, to }) => ({ weekday, from, to })));
  const off = daysOff.filter(
    (d) => d.date >= today && (d.listingId === null || d.listingId === home)
  );
  return (
    <aside className='border-line px-4 py-6 max-xl:border-t lg:px-8 xl:border-l xl:px-6'>
      <h2 className='text-base font-medium'>Viewing hours</h2>
      <p className='mt-0.5 text-xs text-soft'>
        Visitors pick {config.limits.slotMinutes}-minute times, up to{' '}
        {config.limits.bookingDays} days ahead, with {config.limits.noticeHours}{' '}
        hours’ notice.
      </p>
      <Row label='For' className='mt-3'>
        {(id) => (
          <Select
            id={id}
            className={compact}
            value={home ?? ''}
            onChange={(e) => {
              setHome(e.target.value || null);
              setDraft(null);
            }}
          >
            <option value=''>Every home</option>
            {homes.map((h) => (
              <option key={h.id} value={h.id}>
                Only {h.title}
              </option>
            ))}
          </Select>
        )}
      </Row>
      {inherits ? (
        <p className='mt-2 text-xs text-soft'>
          Uses the hours for every home. Change a time to give it its own.
        </p>
      ) : null}
      <ul className='mt-3 border-t border-line'>
        {WEEK.map((weekday) => {
          const mine = rows
            .map((r, i) => ({ ...r, i }))
            .filter((r) => r.weekday === weekday);
          return (
            <li
              key={weekday}
              className='grid grid-cols-[6rem_1fr_auto] items-start gap-2 border-b border-line py-1.5'
            >
              <span className='py-1'>{dayName(weekday)}</span>
              <div className='grid gap-1'>
                {mine.length ? (
                  mine.map((r) => (
                    <div key={r.i} className='flex items-center gap-1.5'>
                      {(['from', 'to'] as const).map((key) => (
                        <select
                          key={key}
                          aria-label={`${dayName(weekday)}, ${key}`}
                          value={r[key]}
                          className='h-8 border border-line bg-paper px-1.5 tabular-nums'
                          onChange={(e) =>
                            edit(
                              rows.map((x, k) =>
                                k === r.i ? { ...x, [key]: e.target.value } : x
                              )
                            )
                          }
                        >
                          {HALF_HOURS.map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      ))}
                      <button
                        type='button'
                        aria-label={`Remove ${r.from} to ${r.to} on ${dayName(weekday)}`}
                        className='grid size-7 place-items-center text-soft hover:text-brick'
                        onClick={() => edit(rows.filter((_, k) => k !== r.i))}
                      >
                        <Cross className='size-3.5' />
                      </button>
                    </div>
                  ))
                ) : (
                  <span className='py-1 text-soft'>No viewings</span>
                )}
              </div>
              <Button
                variant='ghost'
                size='xs'
                aria-label={`Add hours on ${dayName(weekday)}`}
                onClick={() =>
                  edit([
                    ...rows,
                    mine.length
                      ? { weekday, from: '14:00', to: '18:00' }
                      : { weekday, from: '10:00', to: '13:00' }
                  ])
                }
              >
                Add
              </Button>
            </li>
          );
        })}
      </ul>
      <div className='mt-3 flex flex-wrap gap-2'>
        <Button
          size='sm'
          disabled={!draft}
          onClick={async () => {
            if (
              await act(
                () => saveWeek({ data: { listingId: home, rows: draft } }),
                'Hours saved.'
              )
            )
              setDraft(null);
          }}
        >
          Save hours
        </Button>
        {draft ? (
          <Button size='sm' variant='ghost' onClick={() => setDraft(null)}>
            Undo
          </Button>
        ) : home && own.length ? (
          <Button
            size='sm'
            variant='ghost'
            onClick={() =>
              void act(
                () => saveWeek({ data: { listingId: home, rows: [] } }),
                'This home uses the general hours again.'
              )
            }
          >
            Use the general hours
          </Button>
        ) : null}
      </div>

      <h2 className='mt-8 text-base font-medium'>Days off</h2>
      <form
        className='mt-2 flex flex-wrap items-end gap-2'
        onSubmit={async (event) => {
          event.preventDefault();
          if (
            await act(
              () => createDayOff({ data: { date, reason, listingId: home } }),
              'No viewings that day.'
            )
          ) {
            setDate('');
            setReason('');
          }
        }}
      >
        <Input
          type='date'
          aria-label='Day off'
          required
          min={today}
          value={date}
          className={cn(compact, 'w-38')}
          onChange={(e) => setDate(e.target.value)}
        />
        <Input
          aria-label='Reason, only for you'
          placeholder='Reason'
          value={reason}
          maxLength={80}
          className={cn(compact, 'min-w-28 flex-1')}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button type='submit' variant='quiet' size='sm'>
          Add
        </Button>
      </form>
      <ul className='mt-3'>
        {off.map((d) => (
          <li
            key={d.id}
            className='flex justify-between gap-3 border-t border-line py-1.5'
          >
            <span>
              {formatWallShort(d.date)}
              <span className='text-soft'>
                {d.reason ? `, ${d.reason}` : ''}
                {d.listingId ? ' (this home only)' : ''}
              </span>
            </span>
            <button
              type='button'
              className='text-xs text-soft hover:text-brick'
              aria-label={`Remove the day off on ${formatWallShort(d.date)}`}
              onClick={() => void act(() => deleteDayOff({ data: d.id }))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
