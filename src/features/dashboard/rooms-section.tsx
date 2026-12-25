import { useState } from 'react';
import { formatArea } from '~/lib/format';
import type { Opening, Picture, PictureRef, Plan, Room, Side } from '~/lib/types';
import { cn } from '~/lib/utils';
import { PlanDrawing } from '~/components/plan/plan-drawing';
import { Cross } from '~/components/site/icons';
import { Button } from '~/components/ui/button';
import { Checkbox } from '~/components/ui/checkbox';
import { Select } from '~/components/ui/input';
import { compact, Num, Row, Text } from './fields';

const SIDES: Record<Side, string> = {
  u: 'Top',
  r: 'Right',
  d: 'Bottom',
  l: 'Left'
};

/** Rooms as numbers on one side and the drawing they make on the other. */
export function RoomsSection({
  plan,
  pictures,
  library,
  onChange
}: {
  plan: Plan;
  pictures: PictureRef[];
  library: Picture[];
  onChange: (plan: Plan) => void;
}) {
  const [active, setActive] = useState<string | null>(plan.rooms[0]?.id ?? null);
  const room = plan.rooms.find((r) => r.id === active);
  const floor = room?.floor ?? 0;
  const patch = (next: Partial<Room>) =>
    onChange({
      ...plan,
      rooms: plan.rooms.map((r) => (r.id === active ? { ...r, ...next } : r))
    });
  const add = () => {
    const last = plan.rooms.at(-1);
    const id = `r${crypto.randomUUID().slice(0, 8)}`;
    onChange({
      ...plan,
      rooms: [
        ...plan.rooms,
        {
          id,
          name: 'New room',
          x: last ? last.x + last.w : 0,
          y: last?.y ?? 0,
          w: 3,
          d: 3,
          floor: last?.floor ?? 0,
          windows: [],
          doors: [],
          pictureId: null
        }
      ]
    });
    setActive(id);
  };

  return (
    <div className='grid gap-6 xl:grid-cols-2'>
      <div className='min-w-0'>
        <ul className='border-t border-line'>
          {plan.rooms.map((r) => (
            <li key={r.id} className='border-b border-line'>
              <button
                type='button'
                aria-pressed={r.id === active}
                onClick={() => setActive(r.id)}
                className={cn(
                  'figures flex w-full justify-between gap-3 px-2 py-1.5 text-left',
                  r.id === active ? 'bg-moss-wash' : 'hover:bg-ink/4'
                )}
              >
                <span className='truncate'>{r.name || 'Unnamed'}</span>
                <span className='shrink-0 text-soft'>
                  {plan.floors.length > 1 ? `${plan.floors[r.floor]}, ` : ''}
                  {formatArea(r.w * r.d)}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className='mt-3 flex flex-wrap items-end gap-3'>
          <Button variant='quiet' size='sm' onClick={add}>
            Add a room
          </Button>
          <Num
            label='North, degrees clockwise from up'
            value={plan.north}
            min={-360}
            onChange={(north) => onChange({ ...plan, north: north ?? 0 })}
            className='w-56'
          />
        </div>
        <Text
          label='Floors, separated by commas'
          value={plan.floors.join(', ')}
          onChange={(value) =>
            onChange({ ...plan, floors: value.split(',').map((f) => f.trimStart()) })
          }
          className='mt-3'
        />
      </div>
      <div className='min-w-0'>
        <PlanDrawing
          plan={plan}
          floor={floor}
          active={active}
          onActive={setActive}
          className='max-h-96 w-full bg-chalk'
        />
      </div>
      {room ? (
        <fieldset className='min-w-0 border-t border-ink pt-4 xl:col-span-2'>
          <legend className='sr-only'>{room.name}</legend>
          <div className='grid grid-cols-2 gap-3 sm:grid-cols-6'>
            <Text
              label='Name'
              value={room.name}
              onChange={(name) => patch({ name })}
              className='col-span-2'
            />
            <Num label='Width' suffix='m' step={0.1} value={room.w} onChange={(w) => patch({ w: w ?? 0 })} />
            <Num label='Depth' suffix='m' step={0.1} value={room.d} onChange={(d) => patch({ d: d ?? 0 })} />
            <Num label='From the left' suffix='m' step={0.1} min={-60} value={room.x} onChange={(x) => patch({ x: x ?? 0 })} />
            <Num label='From the top' suffix='m' step={0.1} min={-60} value={room.y} onChange={(y) => patch({ y: y ?? 0 })} />
            <Row label='Photo' className='col-span-2'>
              {(id) => (
                <Select
                  id={id}
                  className={compact}
                  value={room.pictureId ?? ''}
                  onChange={(e) => patch({ pictureId: e.target.value || null })}
                >
                  <option value=''>None</option>
                  {pictures
                    .filter((p) => library.some((l) => l.id === p.id))
                    .map((p, i) => (
                      <option key={p.id} value={p.id}>
                        {i + 1}. {(p.caption || p.alt || 'No description').slice(0, 50)}
                      </option>
                    ))}
                </Select>
              )}
            </Row>
            <Row label='Floor' className='col-span-1'>
              {(id) => (
                <Select
                  id={id}
                  className={compact}
                  value={room.floor}
                  onChange={(e) => patch({ floor: Number(e.target.value) })}
                >
                  {plan.floors.map((f, i) => (
                    <option key={i} value={i}>
                      {f || `Floor ${i + 1}`}
                    </option>
                  ))}
                </Select>
              )}
            </Row>
            <label className='flex h-9 items-center gap-2 self-end'>
              <Checkbox
                checked={room.outdoor ?? false}
                onChange={(e) => patch({ outdoor: e.target.checked || undefined })}
              />
              Outdoors
            </label>
          </div>
          <Text
            label='Note'
            value={room.note ?? ''}
            max={200}
            onChange={(note) => patch({ note: note || undefined })}
            className='mt-3'
          />
          <div className='mt-4 grid gap-5 md:grid-cols-2'>
            <Openings
              title='Windows'
              list={room.windows}
              onChange={(windows) => patch({ windows })}
            />
            <Openings
              title='Doors'
              list={room.doors}
              doors
              onChange={(doors) => patch({ doors })}
            />
          </div>
          <Button
            variant='destructive'
            size='xs'
            className='mt-4'
            onClick={() => {
              const rest = plan.rooms.filter((r) => r.id !== room.id);
              onChange({ ...plan, rooms: rest });
              setActive(rest[0]?.id ?? null);
            }}
          >
            Remove {room.name || 'this room'}
          </Button>
        </fieldset>
      ) : null}
    </div>
  );
}

function Openings({
  title,
  list,
  doors = false,
  onChange
}: {
  title: string;
  list: Opening[];
  doors?: boolean;
  onChange: (list: Opening[]) => void;
}) {
  const patch = (i: number, next: Partial<Opening>) =>
    onChange(list.map((o, k) => (k === i ? { ...o, ...next } : o)));
  return (
    <div>
      <p className='text-xs text-soft'>{title}</p>
      {list.map((o, i) => (
        <div key={i} className='mt-1.5 flex items-center gap-2'>
          <Select
            aria-label={`${title} ${i + 1}, wall`}
            className={cn(compact, 'w-24 shrink-0')}
            value={o.side}
            onChange={(e) => patch(i, { side: e.target.value as Side })}
          >
            {Object.entries(SIDES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <input
            type='range'
            min={0}
            max={1}
            step={0.02}
            value={o.at}
            aria-label={`${title} ${i + 1}, place along the wall`}
            className='min-w-12 flex-1 accent-moss'
            onChange={(e) => patch(i, { at: Number(e.target.value) })}
          />
          <Num
            label={`${title} ${i + 1}, width in meters`}
            hideLabel
            step={0.1}
            suffix='m'
            value={o.w ?? (doors ? 0.8 : 1.2)}
            onChange={(w) => patch(i, { w: w ?? undefined })}
            className='w-20 shrink-0'
          />
          {doors ? (
            <label className='flex shrink-0 items-center gap-1.5 text-xs'>
              <Checkbox
                checked={o.open ?? false}
                onChange={(e) =>
                  patch(i, { open: e.target.checked || undefined })
                }
              />
              Gap
            </label>
          ) : null}
          <button
            type='button'
            aria-label={`Remove from ${title.toLowerCase()}: ${SIDES[o.side].toLowerCase()} ${i + 1}`}
            className='grid size-7 shrink-0 place-items-center hover:text-brick'
            onClick={() => onChange(list.filter((_, k) => k !== i))}
          >
            <Cross className='size-4' />
          </button>
        </div>
      ))}
      <Button
        variant='quiet'
        size='xs'
        className='mt-2'
        onClick={() => onChange([...list, { side: 'u', at: 0.5 }])}
      >
        Add a {title.slice(0, -1).toLowerCase()}
      </Button>
    </div>
  );
}
