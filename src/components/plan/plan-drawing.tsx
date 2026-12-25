import { useId, type CSSProperties } from 'react';
import { formatArea, formatLength, formatRoom } from '~/lib/format';
import {
  ends,
  openingWidth,
  patches,
  sunAt,
  daylight,
  type Season,
  type Sun
} from '~/lib/sun';
import type { Opening, Plan, Room } from '~/lib/types';
import { cn } from '~/lib/utils';

const WALL = 0.2;
const r2 = (n: number) => Math.round(n * 100) / 100;

export function extent(rooms: Room[]) {
  if (!rooms.length) return { x0: 0, y0: 0, x1: 8, y1: 6 };
  return {
    x0: Math.min(...rooms.map((r) => r.x)),
    y0: Math.min(...rooms.map((r) => r.y)),
    x1: Math.max(...rooms.map((r) => r.x + r.w)),
    y1: Math.max(...rooms.map((r) => r.y + r.d))
  };
}

/** Splits a name so it fits across a room, or gives up. */
function wrap(name: string, room: number, letter: number): string[] | null {
  const max = Math.floor((room - 0.3) / letter);
  const lines: string[] = [];
  for (const word of name.split(' ')) {
    const last = lines.at(-1);
    if (last && `${last} ${word}`.length <= max)
      lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.every((l) => l.length <= max) ? lines : null;
}

function Door({ room, opening }: { room: Room; opening: Opening }) {
  const width = openingWidth(room, opening, opening.open ? 1.6 : 0.85);
  const [a, b] = ends(room, opening, width);
  const gap = (
    <path
      d={`M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`}
      stroke='var(--paper)'
      strokeWidth={WALL + 0.02}
    />
  );
  if (opening.open || room.outdoor) return gap;
  // The leaf stands open into the room, with its swing drawn thin.
  const into = {
    u: [0, width],
    d: [0, -width],
    l: [width, 0],
    r: [-width, 0]
  }[opening.side];
  const tip = { x: a.x + into[0]!, y: a.y + into[1]! };
  const sweep = opening.side === 'u' || opening.side === 'r' ? 0 : 1;
  return (
    <>
      {gap}
      <path
        d={`M${r2(a.x)} ${r2(a.y)}L${r2(tip.x)} ${r2(tip.y)}`}
        strokeWidth={0.05}
      />
      <path
        d={`M${r2(tip.x)} ${r2(tip.y)}A${width} ${width} 0 0 ${sweep === 0 ? 0 : 1} ${r2(b.x)} ${r2(b.y)}`}
        strokeWidth={0.02}
        strokeOpacity={0.6}
      />
    </>
  );
}

function Window({ room, opening }: { room: Room; opening: Opening }) {
  const [a, b] = ends(room, opening, openingWidth(room, opening, 1.2));
  const d = `M${r2(a.x)} ${r2(a.y)}L${r2(b.x)} ${r2(b.y)}`;
  return (
    <>
      <path d={d} strokeWidth={WALL} />
      <path d={d} stroke='var(--paper)' strokeWidth={WALL - 0.06} />
      <path d={d} strokeWidth={0.03} />
    </>
  );
}

export type PlanDrawingProps = {
  plan: Plan;
  floor?: number;
  active?: string | null;
  onActive?: (id: string) => void;
  sun?: { hour: number; season: Season; latitude: number } | null;
  /** Names and sizes in the rooms. */
  labels?: boolean;
  dimensions?: boolean;
  /** Larger lettering for a plan that is shown small. */
  small?: boolean;
  className?: string;
  title?: string;
};

export function PlanDrawing({
  plan,
  floor = 0,
  active,
  onActive,
  sun,
  labels = true,
  dimensions = true,
  small = false,
  className,
  title
}: PlanDrawingProps) {
  const clip = useId();
  const rooms = plan.rooms.filter((r) => r.floor === floor);
  const box = extent(rooms);
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  // The sun ring needs room around the plan; it is the same for every floor
  // hour and season, so nothing moves while the slider does.
  const ring = Math.max(w, h) * 0.5 + 1.2;
  const padX = dimensions ? 1.7 : 0.3;
  const padY = dimensions ? 1.7 : 0.3;
  const half = {
    x: Math.max(w / 2 + padX, sun ? ring + 0.6 : 0),
    y: Math.max(h / 2 + padY, sun ? ring * 0.86 + 0.6 : 0)
  };
  const vb = [cx - half.x, cy - half.y, half.x * 2, half.y * 2].map(r2);
  const style = { '--vb': vb[2] } as CSSProperties;
  const now: Sun | null = sun ? sunAt(sun.hour, sun.season, sun.latitude) : null;

  /** The sky as a circle: the edge is the horizon, the middle is overhead. */
  const sky = (s: Sun) => {
    const angle = ((s.direction + plan.north) * Math.PI) / 180;
    const radius = ring * Math.cos((Math.max(0, s.height) * Math.PI) / 180);
    return {
      x: r2(cx + Math.sin(angle) * radius),
      y: r2(cy - Math.cos(angle) * radius)
    };
  };
  let track = '';
  if (sun) {
    const [rise, set] = daylight(sun.season, sun.latitude);
    for (let i = 0; i <= 48; i++) {
      const p = sky(
        sunAt(rise + ((set - rise) * i) / 48, sun.season, sun.latitude)
      );
      track += `${i ? 'L' : 'M'}${p.x} ${p.y}`;
    }
  }
  const disc = now && now.height > 0 ? sky(now) : null;

  return (
    <svg
      viewBox={vb.join(' ')}
      className={cn('block', small && 'plan-small', className)}
      style={style}
      role={onActive ? 'group' : 'img'}
      aria-label={title ?? `Floor plan, ${plan.floors[floor] ?? 'floor'}`}
      fill='none'
      stroke='var(--ink)'
    >
      {rooms.map((room) => {
        const on = active === room.id;
        const light = now ? patches(room, now, plan.north) : [];
        return (
          <g key={room.id}>
            <rect
              x={room.x}
              y={room.y}
              width={room.w}
              height={room.d}
              fill={
                on
                  ? 'var(--moss-wash)'
                  : room.outdoor
                    ? 'transparent'
                    : 'var(--paper)'
              }
              stroke='none'
              className='transition-[fill] duration-150'
            />
            {light.length ? (
              <>
                <clipPath id={`${clip}${room.id}`}>
                  <rect
                    x={room.x}
                    y={room.y}
                    width={room.w}
                    height={room.d}
                  />
                </clipPath>
                <g
                  clipPath={`url(#${clip}${room.id})`}
                  fill='#f2c14b'
                  fillOpacity='0.62'
                  stroke='none'
                >
                  {light.map((shape, i) => (
                    <path
                      key={i}
                      d={`M${shape.map((p) => `${r2(p.x)} ${r2(p.y)}`).join('L')}Z`}
                    />
                  ))}
                </g>
              </>
            ) : null}
          </g>
        );
      })}
      <g strokeLinecap='square'>
        {rooms.map((room) => (
          <rect
            key={room.id}
            x={room.x}
            y={room.y}
            width={room.w}
            height={room.d}
            strokeWidth={room.outdoor ? 0.05 : WALL}
            strokeDasharray={room.outdoor ? '0.3 0.2' : undefined}
          />
        ))}
      </g>
      <g>
        {rooms.flatMap((room) =>
          room.windows.map((o, i) => (
            <Window key={`${room.id}w${i}`} room={room} opening={o} />
          ))
        )}
        {rooms.flatMap((room) =>
          room.doors.map((o, i) => (
            <Door key={`${room.id}d${i}`} room={room} opening={o} />
          ))
        )}
      </g>
      {sun ? (
        <g>
          <circle
            cx={cx}
            cy={cy}
            r={ring}
            strokeWidth={0.02}
            strokeOpacity={0.35}
          />
          {(['N', 'E', 'S', 'W'] as const).map((name, i) => {
            const a = ((i * 90 + plan.north) * Math.PI) / 180;
            return (
              <text
                key={name}
                x={cx + Math.sin(a) * ring}
                y={cy - Math.cos(a) * ring}
                className='plan-text'
                stroke='var(--chalk)'
                strokeWidth={0.35}
                strokeLinejoin='round'
                paintOrder='stroke'
                fill='var(--ink)'
                fontWeight={name === 'N' ? 700 : 400}
                textAnchor='middle'
                dominantBaseline='central'
              >
                {name}
              </text>
            );
          })}
          <path
            d={track}
            stroke='#b9791a'
            strokeWidth={0.05}
            strokeDasharray='0.18 0.14'
          />
          {disc ? (
            <circle
              cx={disc.x}
              cy={disc.y}
              r={0.42}
              fill='#f2b632'
              stroke='#8d5a0f'
              strokeWidth={0.05}
            />
          ) : null}
        </g>
      ) : null}
      {labels
        ? rooms.map((room) => {
            // One letter is at most 1.6% of the drawing's width, on a phone.
            const letter = vb[2]! * 0.0158;
            const lines = wrap(room.name, room.w, letter);
            if (!lines) return null;
            const size = room.d > letter * 7 && room.w > letter * 11.5;
            const x = r2(room.x + room.w / 2);
            const rows = lines.length + (size ? 1 : 0);
            return (
              <text
                key={room.id}
                x={x}
                y={r2(room.y + room.d / 2)}
                className='plan-text pointer-events-none'
                stroke='none'
                fill='var(--ink)'
                textAnchor='middle'
              >
                {lines.map((l, i) => (
                  <tspan
                    key={l}
                    x={x}
                    dy={i ? '1.25em' : `${0.35 - ((rows - 1) * 1.25) / 2}em`}
                    fontWeight={550}
                  >
                    {l}
                  </tspan>
                ))}
                {size ? (
                  <tspan x={x} dy='1.25em' fill='var(--ink-soft)'>
                    {formatRoom(room.w, room.d)}
                  </tspan>
                ) : null}
              </text>
            );
          })
        : null}
      {dimensions && !sun ? (
        <Dimensions box={box} rooms={rooms} north={plan.north} />
      ) : null}
      {onActive
        ? rooms.map((room) => (
            <rect
              key={room.id}
              x={room.x}
              y={room.y}
              width={room.w}
              height={room.d}
              fill='transparent'
              stroke={active === room.id ? 'var(--moss)' : 'none'}
              strokeWidth={0.12}
              role='button'
              tabIndex={0}
              aria-pressed={active === room.id}
              aria-label={`${room.name}, ${formatRoom(room.w, room.d)}, ${formatArea(room.w * room.d)}`}
              className='plan-room cursor-pointer'
              onPointerEnter={(e) =>
                e.pointerType === 'mouse' && onActive(room.id)
              }
              onClick={() => onActive(room.id)}
              onFocus={() => onActive(room.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onActive(room.id);
                }
              }}
            />
          ))
        : null}
    </svg>
  );
}

function Dimensions({
  box,
  rooms,
  north
}: {
  box: ReturnType<typeof extent>;
  rooms: Room[];
  north: number;
}) {
  const indoor = rooms.filter((r) => !r.outdoor);
  const b = indoor.length ? extent(indoor) : box;
  const y = box.y0 - 0.85;
  const x = box.x0 - 0.85;
  const a = (north * Math.PI) / 180;
  return (
    <g stroke='var(--brick)' strokeWidth={0.03} fill='var(--brick)'>
      <path
        d={`M${b.x0} ${y}H${b.x1}M${b.x0 - 0.12} ${y + 0.12}l.24 -.24M${b.x1 - 0.12} ${y + 0.12}l.24 -.24M${b.x0} ${y - 0.25}V${box.y0 - 0.25}M${b.x1} ${y - 0.25}V${box.y0 - 0.25}M${x} ${b.y0}V${b.y1}M${x - 0.12} ${b.y0 + 0.12}l.24 -.24M${x - 0.12} ${b.y1 + 0.12}l.24 -.24M${x - 0.25} ${b.y0}H${box.x0 - 0.25}M${x - 0.25} ${b.y1}H${box.x0 - 0.25}`}
      />
      <text
        x={(b.x0 + b.x1) / 2}
        y={y - 0.18}
        className='plan-text'
        textAnchor='middle'
        stroke='none'
      >
        {formatLength(b.x1 - b.x0)}
      </text>
      <text
        transform={`translate(${x - 0.18} ${(b.y0 + b.y1) / 2}) rotate(-90)`}
        className='plan-text'
        textAnchor='middle'
        stroke='none'
      >
        {formatLength(b.y1 - b.y0)}
      </text>
      <g
        transform={`translate(${box.x1 + 0.9} ${box.y1 - 0.4})`}
        stroke='var(--ink)'
        fill='var(--ink)'
      >
        <path
          transform={`rotate(${north})`}
          d='M0 .55V-.55M-.2 -.2L0 -.6L.2 -.2Z'
          strokeWidth={0.04}
        />
        <text
          x={Math.sin(a) * 0.95}
          y={-Math.cos(a) * 0.95}
          className='plan-text'
          stroke='none'
          textAnchor='middle'
          dominantBaseline='central'
        >
          N
        </text>
      </g>
    </g>
  );
}
