import { Link } from '@tanstack/react-router';
import { useMemo, useRef } from 'react';
import { formatPin, STATUS_LABEL } from '~/lib/format';
import type { Pin } from '~/server/homes';
import { cn } from '~/lib/utils';
import { at } from './town-map';

/** Price labels where there is room for them, dots where there isn't. */
function arrange(pins: Pin[], scale: number, first: string | null) {
  const placed: { x: number; y: number }[] = [];
  const labelled = new Set<string>();
  const order = [...pins].sort(
    (a, b) => Number(b.id === first) - Number(a.id === first) || a.y - b.y
  );
  for (const pin of order) {
    const p = { x: pin.x * scale, y: pin.y * scale };
    if (
      placed.every((q) => Math.abs(q.x - p.x) > 64 || Math.abs(q.y - p.y) > 30)
    ) {
      placed.push(p);
      labelled.add(pin.id);
    }
  }
  return labelled;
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
  const labelled = useMemo(
    () => arrange(pins, Math.round(scale * 20) / 20, null),
    [pins, scale]
  );
  const shown = useRef(new Set<string>());
  return pins.map((pin) => {
    const on = active === pin.id;
    const label = labelled.has(pin.id) || on;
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
            'group absolute bottom-0 left-0 flex -translate-x-1/2 flex-col items-center focus-visible:outline-offset-4',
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
                  'absolute bottom-0 size-1.5 translate-y-1/2 rounded-full',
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
