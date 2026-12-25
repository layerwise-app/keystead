import { useId, useMemo, useState } from 'react';
import { config } from '~/config';
import { facing, formatArea, formatRoom } from '~/lib/format';
import {
  clock,
  daylight,
  SEASONS,
  sunHours,
  type Season
} from '~/lib/sun';
import type { Picture, Plan } from '~/lib/types';
import { cn } from '~/lib/utils';
import { Photo } from '~/components/site/photo';
import { PlanDrawing } from './plan-drawing';

/** The plan and its rooms, linked: point at one and the other answers. */
export function LinkedPlan({
  plan,
  pictures
}: {
  plan: Plan;
  pictures: Picture[];
}) {
  const id = useId();
  const [active, setActive] = useState(
    () => (plan.rooms.find((r) => r.pictureId) ?? plan.rooms[0])?.id ?? null
  );
  const [season, setSeason] = useState<Season>('june');
  const [hour, setHour] = useState<number | null>(null);
  const room = plan.rooms.find((r) => r.id === active);
  const floor = room?.floor ?? 0;
  const picture =
    room?.pictureId && pictures.find((p) => p.id === room.pictureId);
  const [rise, set] = daylight(season, config.latitude);
  const direction = room ? facing(room.windows, plan.north) : '';
  const lit = useMemo(
    () => (room ? sunHours(room, season, config.latitude, plan.north) : []),
    [room, season, plan.north]
  );
  // Every photo the plan can show, stacked, so pointing never waits.
  const shown = useMemo(
    () =>
      pictures.filter((p) => plan.rooms.some((r) => r.pictureId === p.id)),
    [pictures, plan.rooms]
  );
  if (!plan.rooms.length) return null;

  const start = Math.ceil(rise * 4) / 4;
  const end = Math.floor(set * 4) / 4;
  const time = hour === null ? null : Math.min(end, Math.max(start, hour));

  return (
    <div className='grid gap-8 lg:grid-cols-12 lg:gap-10'>
      <div className='lg:col-span-7'>
        {plan.floors.length > 1 ? (
          <div className='mb-4 flex flex-wrap gap-x-6 text-sm' role='group' aria-label='Floor'>
            {plan.floors.map((name, i) => (
              <button
                key={name}
                type='button'
                aria-pressed={floor === i}
                onClick={() =>
                  setActive(
                    (
                      plan.rooms.find((r) => r.floor === i && r.pictureId) ??
                      plan.rooms.find((r) => r.floor === i)
                    )?.id ?? active
                  )
                }
                className={cn(
                  'border-b-2 py-1.5',
                  floor === i
                    ? 'border-ink'
                    : 'border-transparent text-soft hover:text-ink'
                )}
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}
        <PlanDrawing
          plan={plan}
          floor={floor}
          active={active}
          onActive={setActive}
          sun={
            time === null
              ? null
              : { hour: time, season, latitude: config.latitude }
          }
          className='max-h-[38rem] w-full'
        />
        <div className='mt-5 border-t border-ink pt-4'>
          <div className='flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2'>
            <label htmlFor={`${id}sun`} className='font-medium'>
              Sun{' '}
              <span className='figures font-normal text-soft'>
                {time === null ? 'from morning to evening' : `at ${clock(time)}`}
              </span>
            </label>
            <div className='flex gap-4 text-sm' role='group' aria-label='Season'>
              {(Object.keys(SEASONS) as Season[]).map((key) => (
                <button
                  key={key}
                  type='button'
                  aria-pressed={season === key}
                  onClick={() => {
                    setSeason(key);
                    setHour(hour ?? 10);
                  }}
                  className={cn(
                    'border-b py-0.5',
                    season === key
                      ? 'border-ink'
                      : 'border-transparent text-soft hover:text-ink'
                  )}
                >
                  {SEASONS[key].label}
                </button>
              ))}
            </div>
          </div>
          <input
            id={`${id}sun`}
            type='range'
            min={start}
            max={end}
            step={0.25}
            value={time ?? start}
            aria-valuetext={clock(time ?? start)}
            onChange={(e) => setHour(Number(e.target.value))}
            className='sun-slider mt-3'
          />
          <div className='figures mt-1 flex justify-between text-xs text-soft'>
            <span>Sunrise {clock(start)}</span>
            {time === null ? (
              <span>Drag to see the light move</span>
            ) : (
              <button
                type='button'
                className='link'
                onClick={() => setHour(null)}
              >
                Show measurements
              </button>
            )}
            <span>Sunset {clock(end)}</span>
          </div>
          <p className='mt-2 text-xs text-soft'>
            Sun time, about an hour behind the clock in summer.
          </p>
        </div>
      </div>

      <div className='lg:col-span-5'>
        <div className='lg:sticky lg:top-24'>
          <div className='relative aspect-3/2 bg-water/60'>
            {shown.map((p) => (
              <Photo
                key={p.id}
                picture={p}
                sizes='(min-width: 62rem) 40vw, 92vw'
                aria-hidden={p !== picture}
                className={cn(
                  'absolute inset-0 size-full transition-opacity duration-200',
                  p === picture ? 'opacity-100' : 'opacity-0'
                )}
              />
            ))}
            {picture ? null : (
              <p className='absolute inset-0 grid place-items-center px-8 text-center text-sm text-soft'>
                No photo of this room. It’s drawn to size on the plan.
              </p>
            )}
          </div>
          {room ? (
            <div className='mt-4 lg:min-h-40' aria-live='polite'>
              <h3 className='title-2'>{room.name}</h3>
              <p className='figures mt-1'>
                {formatRoom(room.w, room.d)}, {formatArea(room.w * room.d)}
              </p>
              <p className='mt-2 text-sm text-soft'>
                {room.outdoor
                  ? 'Outside.'
                  : direction
                    ? `Faces ${direction}.`
                    : 'No window of its own.'}{' '}
                {direction || room.outdoor
                  ? lit.length
                    ? `Sun in ${SEASONS[season].label.replace(', ', ' and ')} from ${lit.map(([a, b]) => `${clock(a)} to ${clock(b)}`).join(' and ')}.`
                    : `No direct sun in ${SEASONS[season].label.replace(', ', ' or ')}.`
                  : ''}
              </p>
              {room.note ? <p className='mt-2 text-sm'>{room.note}</p> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
