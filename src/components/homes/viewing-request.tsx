import { useMutation } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { config } from '~/config';
import { track } from '~/lib/analytics';
import {
  formatWall,
  formatWallShort,
  formatWallTime,
  isClosed
} from '~/lib/format';
import { loadSlots, submitViewing } from '~/lib/site.functions';
import type { SlotDay } from '~/lib/slots';
import type { PublicHome } from '~/lib/types';
import { cn } from '~/lib/utils';
import {
  Field,
  focusError,
  FormError,
  formValues,
  PRIVACY,
  Sent,
  Small,
  Trap
} from '~/components/site/form';
import { ArrowLeft, ArrowRight } from '~/components/site/icons';
import { InquiryForm } from '~/components/site/inquiry-form';
import { Button } from '~/components/ui/button';

export function ViewingRequest({
  home,
  days: first
}: {
  home: Pick<PublicHome, 'slug' | 'title' | 'status'>;
  days: SlotDay[];
}) {
  const [mode, setMode] = useState<'time' | 'message'>(
    first.length ? 'time' : 'message'
  );
  const [days, setDays] = useState(first);
  const [day, setDay] = useState(first[0]?.day ?? '');
  const [time, setTime] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const send = useMutation({
    mutationFn: (data: Record<string, string>) =>
      submitViewing({ data: { ...data, slug: home.slug, startsAt: time } }),
    onSuccess: async (result) => {
      if (result.ok) {
        track('viewing_requested', { home: home.slug });
        return;
      }
      if (result.errors.startsAt && time) {
        // Someone else was first: show what is still open.
        const fresh = await loadSlots({ data: home.slug });
        setDays(fresh);
        setTime(null);
        if (!fresh.some((d) => d.day === day)) setDay(fresh[0]?.day ?? '');
      }
      if (form.current) focusError(form.current);
    }
  });
  const errors = send.data && !send.data.ok ? send.data.errors : undefined;

  if (isClosed(home.status))
    return (
      <div>
        <h2 className='title-2'>
          {home.status === 'sold' ? 'This one is sold' : 'This one is let'}
        </h2>
        <p className='mt-2 mb-5 text-sm text-soft'>
          Looking for something like it? Tell me what you liked and I’ll call
          when I have one.
        </p>
        <InquiryForm
          kind='message'
          slug={home.slug}
          submit='Send'
          done='I’ll be in touch when something similar comes up.'
        />
      </div>
    );

  if (send.data?.ok)
    return (
      <Sent>
        <h2 className='title-2'>I’m holding this time for you</h2>
        <p className='figures mt-3 text-lg'>{formatWall(send.data.startsAt)}</p>
        <p className='mt-3 text-sm text-soft'>
          I’ll confirm it myself, usually the same day. You’ll get an email with
          a private link and a calendar file.
        </p>
        {send.data.token ? (
          <Button asChild variant='outline' className='mt-5'>
            <Link to='/viewing/$token' params={{ token: send.data.token }}>
              See your request
            </Link>
          </Button>
        ) : null}
      </Sent>
    );

  const times = days.find((d) => d.day === day)?.times ?? [];
  return (
    <div>
      <h2 className='title-2'>
        {mode === 'time' ? 'See it for yourself' : 'Ask me about it'}
      </h2>
      <p className='mt-1.5 text-sm text-soft'>
        {mode === 'time'
          ? `I show every home myself. ${config.limits.slotMinutes} minutes, no crowd.`
          : days.length
            ? 'I answer within one working day.'
            : 'There are no open times at the moment. Leave a message and I’ll find one.'}
      </p>
      {mode === 'message' ? (
        <div className='mt-5'>
          <InquiryForm
            kind='message'
            slug={home.slug}
            submit='Send message'
            done='I answer within one working day.'
          />
        </div>
      ) : (
        <form
          ref={form}
          noValidate
          className='relative mt-4 grid grid-cols-[minmax(0,1fr)] gap-4'
          onSubmit={(event) => {
            event.preventDefault();
            send.mutate(formValues(event.currentTarget));
          }}
        >
          <Trap />
          <fieldset className='min-w-0'>
            <legend className='sr-only'>Day</legend>
            <div className='flex items-stretch'>
              <div
                ref={strip}
                className='flex min-w-0 flex-1 [scrollbar-width:none] snap-x overflow-x-auto border border-input'
              >
                {days.map((d) => {
                  const [name, ...rest] = formatWallShort(d.day).split(', ');
                  return (
                    <label
                      key={d.day}
                      className='relative w-1/4 min-w-18 shrink-0 cursor-pointer snap-start border-l border-line py-2 text-center text-xs leading-snug first:border-l-0 hover:bg-moss-wash has-checked:bg-moss has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-ink'
                    >
                      <input
                        type='radio'
                        name='day'
                        className='sr-only'
                        checked={d.day === day}
                        onChange={() => {
                          setDay(d.day);
                          setTime(null);
                        }}
                      />
                      {name}
                      <br />
                      <span className='text-sm font-medium'>
                        {rest.join(', ')}
                      </span>
                    </label>
                  );
                })}
              </div>
              {days.length > 4 ? (
                <div className='ml-1 flex flex-col justify-between'>
                  {([-1, 1] as const).map((way) => (
                    <button
                      key={way}
                      type='button'
                      aria-label={way > 0 ? 'Later days' : 'Earlier days'}
                      className='grid h-7 w-8 place-items-center hover:text-brick'
                      onClick={() =>
                        strip.current?.scrollBy({
                          left: way * strip.current.clientWidth,
                          behavior: 'smooth'
                        })
                      }
                    >
                      {way > 0 ? <ArrowRight /> : <ArrowLeft />}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </fieldset>
          <fieldset
            aria-invalid={errors?.startsAt ? true : undefined}
            tabIndex={-1}
            className='outline-none'
          >
            <legend className='sr-only'>Time</legend>
            <div className='grid grid-cols-4 gap-1.5'>
              {times.map((t) => (
                <label
                  key={t}
                  className='figures relative cursor-pointer border border-line bg-paper py-2 text-center text-sm hover:border-ink has-checked:border-moss has-checked:bg-moss has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink'
                >
                  <input
                    type='radio'
                    name='time'
                    className='sr-only'
                    checked={time === t}
                    onChange={() => setTime(t)}
                  />
                  {formatWallTime(t)}
                </label>
              ))}
            </div>
            {errors?.startsAt && !time ? (
              <p role='alert' className='mt-2 text-sm text-brick'>
                {errors.startsAt}
              </p>
            ) : null}
          </fieldset>
          <Field label='Name' name='name' autoComplete='name' errors={errors} />
          <Field
            label='Email'
            name='email'
            type='email'
            autoComplete='email'
            errors={errors}
          />
          <Field
            label='Phone'
            name='phone'
            type='tel'
            autoComplete='tel'
            optional
            errors={errors}
          />
          <Field
            label='Anything I should know'
            name='message'
            multiline
            rows={2}
            optional
            errors={errors}
          />
          <FormError>
            {errors?.form ??
              (send.isError
                ? `This didn’t send. Check your connection and try again, or call me on ${config.agent.phone}.`
                : null)}
          </FormError>
          <Button type='submit' size='lg' disabled={send.isPending}>
            {send.isPending
              ? 'Sending…'
              : time
                ? `Request ${formatWallShort(time)}, ${formatWallTime(time)}`
                : 'Request a viewing'}
          </Button>
          <Small>{PRIVACY}</Small>
        </form>
      )}
      {days.length ? (
        <button
          type='button'
          className={cn('link mt-4 text-sm')}
          onClick={() => setMode(mode === 'time' ? 'message' : 'time')}
        >
          {mode === 'time'
            ? 'Leave a message instead'
            : 'Pick a time to see it instead'}
        </button>
      ) : null}
    </div>
  );
}
