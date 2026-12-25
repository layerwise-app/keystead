import { Link } from '@tanstack/react-router';
import { useMemo, useRef } from 'react';
import { QUARTERS } from '~/data/map';
import { formatPin, STATUS_LABEL } from '~/lib/format';
import type { Pin } from '~/server/homes';
import { cn } from '~/lib/utils';
import { at, nameSize } from './town-map';

type Rect = { x0: number; y0: number; x1: number; y1: number };
type Place = { below: boolean; label: boolean };

const LABEL_HEIGHT = 30;
const hits = (a: Rect, b: Rect) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** The room a neighborhood's name takes on screen. */
const nameBoxes = (scale: number): Rect[] =>
  QUARTERS.map(({ name, label }) => {
    const size = nameSize(scale) * 16;
    const w = name.length * size * 0.29 + 4;
    const h = size / 2 + 3;
    const [x, y] = [label.x * scale, label.y * scale];
    return { x0: x - w, y0: y - h, x1: x + w, y1: y + h };
  });

/**
 * Price labels above their point, or below it where that would cover a
 * neighborhood's name or another price. Dots where neither side has room.
 */
function arrange(pins: Pin[], scale: number) {
  const names = nameBoxes(scale);
  const taken = [...names];
  const places = new Map<string, Place>();
  for (const pin of [...pins].sort((a, b) => a.y - b.y)) {
    const [x, y] = [pin.x * scale, pin.y * scale];
    const w = formatPin(pin.price).length * 3.8 + 9;
    const box = (below: boolean): Rect => ({
      x0: x - w,
      x1: x + w,
      y0: below ? y - 4 : y - LABEL_HEIGHT,
      y1: below ? y + LABEL_HEIGHT : y + 4
    });
    const side = [false, true].find((below) =>
      taken.every((other) => !hits(box(below), other))
    );
    if (side !== undefined) taken.push(box(side));
    places.set(pin.id, {
      label: side !== undefined,
      // Where a dot's label opens when its home is pointed at.
      below: side ?? names.some((name) => hits(box(false), name))
    });
  }
  return places;
}

export function Pins({
  pins,
  scale,
  active,
  onActive,
  onOpen,
  faded,
  peek = false
}: {
  pins: Pin[];
  scale: number;
  active: string | null;
  onActive: (id: string | null) => void;
  onOpen?: (pin: Pin) => void;
  /** Pins that are outside the drawn window or on another page. */
  faded?: Set<string>;
  /** The first tap shows a pin's home, the second opens it. */
  peek?: boolean;
}) {
  const places = useMemo(
    () => arrange(pins, Math.round(scale * 20) / 20),
    [pins, scale]
  );
  const shown = useRef(new Set<string>());
  return pins.map((pin) => {
    const on = active === pin.id;
    const place = places.get(pin.id);
    const label = place?.label || on;
    const below = place?.below;
    return (
      <span
        key={pin.id}
        className={cn('town-map-at', on ? 'z-20' : label ? 'z-10' : 'z-[5]')}
        style={at(pin)}
      >
        {pin.approximate ? (
          <span
            className={cn(
              'pointer-events-none absolute -translate-1/2 rounded-full border border-dashed transition-colors',
              on ? 'border-brick bg-brick/12' : 'border-ink/35 bg-ink/4'
            )}
            style={{
              width: `calc(84 * var(--s))`,
              height: `calc(84 * var(--s))`
            }}
          />
        ) : null}
        <Link
          to='/homes/$slug'
          params={{ slug: pin.slug }}
          draggable={false}
          onClick={(event) => {
            if (peek && !shown.current.has(pin.id)) {
              event.preventDefault();
              shown.current = new Set([pin.id]);
              onActive(pin.id);
              return;
            }
            onOpen?.(pin);
          }}
          onPointerEnter={(e) => e.pointerType === 'mouse' && onActive(pin.id)}
          onPointerLeave={(e) => e.pointerType === 'mouse' && onActive(null)}
          onFocus={() => onActive(pin.id)}
          onBlur={() => peek || onActive(null)}
          aria-label={`${pin.title}, ${formatPin(pin.price)}, ${STATUS_LABEL[pin.status]}${pin.approximate ? ', position approximate' : ''}`}
          className={cn(
            'group absolute left-0 flex -translate-x-1/2 items-center focus-visible:outline-offset-4',
            label && below ? 'top-0 flex-col-reverse' : 'bottom-0 flex-col',
            !label && 'translate-y-1/2 p-2'
          )}
        >
          {label ? (
            <>
              <span
                className={cn(
                  'border px-1.5 py-1 text-xs leading-none font-semibold whitespace-nowrap tabular-nums transition-colors duration-150',
                  on
                    ? 'border-brick bg-brick text-white'
                    : faded?.has(pin.id)
                      ? 'border-ink/50 bg-chalk text-soft'
                      : 'border-ink bg-paper text-ink'
                )}
              >
                {formatPin(pin.price)}
              </span>
              {/* The stem grows, which lifts the label off the ground. */}
              <span
                className={cn(
                  'w-px transition-[height,background-color] duration-200 ease-survey',
                  on ? 'h-5 bg-brick' : 'h-1.5 bg-ink'
                )}
              />
              <span
                className={cn(
                  'absolute size-1.5 rounded-full',
                  below ? 'top-0 -translate-y-1/2' : 'bottom-0 translate-y-1/2',
                  on ? 'bg-brick' : 'bg-ink'
                )}
              />
            </>
          ) : (
            <span className='block size-2.5 rounded-full border-2 border-paper bg-ink outline outline-ink' />
          )}
        </Link>
      </span>
    );
  });
}
