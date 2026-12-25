import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode
} from 'react';
import { FULL_VIEW, MAP, PARKS, PLACES, QUARTERS, SOUNDINGS, STREETS } from '~/data/map';
import { toLoop, type Box } from '~/lib/geo';
import type { Point } from '~/lib/types';
import { cn } from '~/lib/utils';
import { Loop, Minus, Plus } from '~/components/site/icons';
import { Terrain } from './terrain';

type View = { cx: number; cy: number; w: number; h: number };
const fromBox = (b: Box): View => ({
  cx: (b.x0 + b.x1) / 2,
  cy: (b.y0 + b.y1) / 2,
  w: b.x1 - b.x0,
  h: b.y1 - b.y0
});
const MIN_SPAN = 130;
const MAX_SPAN = 1150;
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** Position of anything placed on the map, for the `town-map-at` class. */
export const at = (p: Point) => ({ '--x': p.x, '--y': p.y }) as CSSProperties;

/** Neighborhood names are smaller when the whole town is on a phone. */
export const nameSize = (scale: number) => (scale < 0.5 ? 0.7 : 0.95);

export type TownMapProps = {
  /** What to show first, and again whenever it changes. */
  box?: Box;
  /** Called when a visitor has finished moving the map. */
  onMove?: (visible: Box) => void;
  /** Turns off panning and zooming. */
  still?: boolean;
  highlight?: string[];
  loop?: Point[] | null;
  /** Shows the drawing tool. */
  onLoop?: (loop: Point[] | null) => void;
  /** Called with the place that was clicked. */
  onPick?: (point: Point) => void;
  /** Pins and marks, placed with the `town-map-at` class. */
  children?: ReactNode;
  /** Controls above the map. */
  overlay?: ReactNode;
  label: string;
  className?: string;
  onScale?: (pixelsPerUnit: number) => void;
};

export function TownMap({
  box = FULL_VIEW,
  onMove,
  still = false,
  highlight,
  loop = null,
  onLoop,
  onPick,
  children,
  overlay,
  label,
  className,
  onScale
}: TownMapProps) {
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [view, setView] = useState(() => fromBox(box));
  const [drawing, setDrawing] = useState(false);
  const [trail, setTrail] = useState<Point[]>([]);
  const [cursor, setCursor] = useState<Point | null>(null);
  const live = useRef({ view, size, moved: false });
  live.current.view = view;
  live.current.size = size;

  useEffect(() => {
    const element = root.current!;
    const observer = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = element;
      if (w && h) setSize({ w, h });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const scale = size ? Math.min(size.w / view.w, size.h / view.h) : null;
  useEffect(() => {
    if (scale) onScale?.(scale);
  }, [scale, onScale]);

  // A new box from outside (a link, Back, "whole map") moves the window. The
  // echo of our own move doesn't.
  const key = `${box.x0},${box.y0},${box.x1},${box.y1}`;
  const echo = useRef(key);
  useEffect(() => {
    if (echo.current === key) return;
    echo.current = key;
    setView(fromBox(box));
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const visible = useCallback((v = live.current.view): Box => {
    const s = live.current.size;
    if (!s)
      return {
        x0: v.cx - v.w / 2,
        y0: v.cy - v.h / 2,
        x1: v.cx + v.w / 2,
        y1: v.cy + v.h / 2
      };
    const k = Math.min(s.w / v.w, s.h / v.h);
    return {
      x0: Math.round(v.cx - s.w / k / 2),
      y0: Math.round(v.cy - s.h / k / 2),
      x1: Math.round(v.cx + s.w / k / 2),
      y1: Math.round(v.cy + s.h / k / 2)
    };
  }, []);

  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);
  const moved = useCallback(
    (delay: number) => {
      if (!onMove) return;
      clearTimeout(settle.current);
      settle.current = setTimeout(() => {
        const b = visible();
        echo.current = `${b.x0},${b.y0},${b.x1},${b.y1}`;
        // From here the view is exactly the box that goes in the address.
        setView(fromBox(b));
        onMove(b);
      }, delay);
    },
    [onMove, visible]
  );

  const pan = useCallback((dx: number, dy: number) => {
    setView((v) => ({
      ...v,
      cx: clamp(v.cx + dx, -60, MAP.width + 60),
      cy: clamp(v.cy + dy, -60, MAP.height + 60)
    }));
  }, []);
  /** Zooms while the given screen point stays over the same place. */
  const zoom = useCallback((factor: number, px?: number, py?: number) => {
    setView((v) => {
      const s = live.current.size;
      const next = clamp(v.w / factor, MIN_SPAN, MAX_SPAN);
      const f = v.w / next;
      if (!s || px === undefined || py === undefined)
        return { ...v, w: next, h: v.h / f };
      const k = Math.min(s.w / v.w, s.h / v.h);
      const ox = (px - s.w / 2) / k;
      const oy = (py - s.h / 2) / k;
      return {
        cx: clamp(v.cx + ox - ox / f, -60, MAP.width + 60),
        cy: clamp(v.cy + oy - oy / f, -60, MAP.height + 60),
        w: next,
        h: v.h / f
      };
    });
  }, []);

  // The wheel has to be stopped before the page scrolls, which React's own
  // listener can't do.
  useEffect(() => {
    if (still) return;
    const element = root.current!;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const r = element.getBoundingClientRect();
      const strength = event.ctrlKey ? 0.012 : 0.0022;
      zoom(
        Math.exp(-clamp(event.deltaY, -240, 240) * strength),
        event.clientX - r.left,
        event.clientY - r.top
      );
      moved(260);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [still, zoom, moved]);

  const toMap = (event: { clientX: number; clientY: number }): Point => {
    const r = root.current!.getBoundingClientRect();
    const v = live.current.view;
    const k = Math.min(r.width / v.w, r.height / v.h);
    return {
      x: v.cx + (event.clientX - r.left - r.width / 2) / k,
      y: v.cy + (event.clientY - r.top - r.height / 2) / k
    };
  };

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const [grabbing, setGrabbing] = useState(false);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (still && !onPick) return;
    if (event.button !== 0) return;
    if ((event.target as Element).closest('[data-map-control]')) return;
    live.current.moved = false;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY
    });
    if (drawing) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setCursor(null);
      setTrail([toMap(event)]);
    }
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    if (drawing) {
      const p = toMap(event);
      setTrail((t) => {
        const end = t.at(-1);
        return end && Math.hypot(end.x - p.x, end.y - p.y) * (scale ?? 1) < 3
          ? t
          : [...t, p];
      });
      return;
    }
    if (still) return;
    const next = { x: event.clientX, y: event.clientY };
    if (
      !live.current.moved &&
      Math.hypot(next.x - last.x, next.y - last.y) < 4
    )
      return;
    if (!live.current.moved) {
      live.current.moved = true;
      setGrabbing(true);
      // Taken only once it is a drag, so a click still reaches a pin.
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const others = [...pointers.current].filter(
      ([id]) => id !== event.pointerId
    );
    const k = scale ?? 1;
    if (others.length) {
      const [, other] = others[0]!;
      const r = root.current!.getBoundingClientRect();
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(next.x - other.x, next.y - other.y);
      if (before > 0 && after > 0)
        zoom(
          after / before,
          (next.x + other.x) / 2 - r.left,
          (next.y + other.y) / 2 - r.top
        );
      pan(-(next.x - last.x) / 2 / k, -(next.y - last.y) / 2 / k);
    } else pan(-(next.x - last.x) / k, -(next.y - last.y) / k);
    pointers.current.set(event.pointerId, next);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    if (drawing) {
      finish(trail);
      return;
    }
    setGrabbing(false);
    if (live.current.moved) moved(90);
    else if (onPick && event.type === 'pointerup') {
      const p = toMap(event);
      onPick({ x: Math.round(p.x), y: Math.round(p.y) });
    }
  };

  function finish(points: Point[]) {
    const closed = toLoop(points);
    setTrail([]);
    if (!closed) return; // A tap, not a loop: stay ready to draw.
    setDrawing(false);
    setCursor(null);
    onLoop?.(closed);
  }
  function stopDrawing() {
    setDrawing(false);
    setTrail([]);
    setCursor(null);
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const step = (scale ? 70 / scale : 60) * (event.shiftKey ? 2 : 1);
    const move = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1]
    }[event.key];
    if (drawing) {
      if (move) {
        const from = cursor ?? { x: view.cx, y: view.cy };
        const small = step / (event.shiftKey ? 2 : 5);
        setCursor({ x: from.x + move[0]! * small, y: from.y + move[1]! * small });
      } else if (event.key === 'Enter' || event.key === ' ') {
        const p = cursor ?? { x: view.cx, y: view.cy };
        const first = trail[0];
        if (
          first &&
          trail.length > 2 &&
          Math.hypot(first.x - p.x, first.y - p.y) < 14
        )
          finish(trail);
        else setTrail((t) => [...t, p]);
        setCursor(p);
      } else if (event.key === 'Backspace') setTrail((t) => t.slice(0, -1));
      else if (event.key === 'Escape') stopDrawing();
      else return;
      event.preventDefault();
      return;
    }
    if (still) return;
    if (move) pan(move[0]! * step, move[1]! * step);
    else if (event.key === '+' || event.key === '=') zoom(1.4);
    else if (event.key === '-') zoom(1 / 1.4);
    else return;
    event.preventDefault();
    moved(320);
  };

  const shape = drawing ? trail : (loop ?? []);
  const path = shape.length
    ? `M${shape.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`
    : '';
  const near = scale !== null && scale > 1.35;
  const small = scale !== null && nameSize(scale) < 0.8;
  const names = useMemo(
    () => (
      <>
        {QUARTERS.map((q) => (
          <span
            key={q.id}
            className={cn(
              'town-map-at pointer-events-none',
              small ? 'text-[0.7rem]' : 'text-[0.95rem]',
              highlight && !highlight.includes(q.id) && 'opacity-60'
            )}
            style={at(q.label)}
          >
            <span className='block -translate-1/2 font-display leading-none whitespace-nowrap text-ink/75 [text-shadow:0_0_3px_var(--chalk),0_0_3px_var(--chalk),0_0_6px_var(--chalk)]'>
              {q.name}
            </span>
          </span>
        ))}
        {SOUNDINGS.map((s) => (
          <span
            key={`${s.x},${s.y}`}
            className='town-map-at pointer-events-none'
            style={at(s)}
          >
            <span className='block -translate-1/2 font-display text-[0.7rem] leading-none text-ink/45 italic'>
              {s.depth}
            </span>
          </span>
        ))}
        <span
          className='town-map-at pointer-events-none'
          style={at({ x: 250, y: 632 })}
        >
          <span className='block -translate-1/2 font-display text-lg leading-none whitespace-nowrap text-ink/60 italic'>
            Verrin Sound
          </span>
        </span>
        {near
          ? [
              ...STREETS,
              ...PLACES.map((p) => ({ ...p, angle: 0 })),
              ...PARKS.map((p) => ({ name: p.name, ...p.label, angle: 0 }))
            ].map((s) => (
              <span
                key={s.name}
                className='town-map-at pointer-events-none'
                style={at(s)}
              >
                <span
                  className='block text-[0.6875rem] leading-none whitespace-nowrap text-ink/70 [text-shadow:0_0_2px_var(--chalk),0_0_2px_var(--chalk),0_0_4px_var(--chalk)]'
                  style={{
                    transform: `translate(-50%,-50%) rotate(${s.angle > 90 ? s.angle - 180 : s.angle}deg)`
                  }}
                >
                  {s.name}
                </span>
              </span>
            ))
          : null}
      </>
    ),
    [near, small, highlight]
  );

  return (
    <div
      ref={root}
      role='group'
      aria-label={label}
      tabIndex={still && !onPick ? undefined : 0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={cn(
        'town-map relative overflow-hidden bg-water select-none focus-visible:-outline-offset-2',
        !still && 'touch-none',
        drawing || onPick
          ? 'cursor-crosshair'
          : still
            ? ''
            : grabbing
              ? 'cursor-grabbing'
              : 'cursor-grab',
        className
      )}
    >
      <div
        className={cn(
          'town-map-plane absolute inset-0',
          drawing && 'pointer-events-none'
        )}
        style={
          {
            '--cx': view.cx,
            '--cy': view.cy,
            '--bw': view.w,
            '--bh': view.h
          } as CSSProperties
        }
      >
        <svg
          viewBox={`${view.cx - view.w / 2} ${view.cy - view.h / 2} ${view.w} ${view.h}`}
          className='absolute inset-0 size-full overflow-hidden'
          aria-hidden
        >
          <Terrain highlight={highlight} />
          {path ? (
            <path
              d={drawing ? path : `${path}Z`}
              fill='var(--brick)'
              fillOpacity={drawing ? 0.05 : 0.1}
              stroke='var(--brick)'
              strokeWidth='2'
              strokeLinejoin='round'
              strokeDasharray={drawing ? undefined : '7 4'}
              vectorEffect='non-scaling-stroke'
            />
          ) : null}
        </svg>
        {names}
        {children}
        {drawing && cursor ? (
          <span className='town-map-at' style={at(cursor)}>
            <svg
              viewBox='0 0 40 40'
              className='size-10 -translate-1/2 text-brick'
              aria-hidden
            >
              <path
                d='M20 2v14M20 24v14M2 20h14M24 20h14'
                stroke='currentColor'
                strokeWidth='1.5'
              />
            </svg>
          </span>
        ) : null}
      </div>
      {size && scale && !still ? (
        <Graticule size={size} box={visible(view)} scale={scale} />
      ) : null}
      {still ? null : (
        <div
          data-map-control
          className='absolute right-7 bottom-9 flex cursor-default flex-col border border-ink bg-paper'
        >
          <button
            type='button'
            aria-label='Zoom in'
            className='grid size-10 place-items-center hover:bg-moss-wash'
            onClick={() => {
              zoom(1.5);
              moved(200);
            }}
          >
            <Plus />
          </button>
          <button
            type='button'
            aria-label='Zoom out'
            className='grid size-10 place-items-center border-t border-line hover:bg-moss-wash'
            onClick={() => {
              zoom(1 / 1.5);
              moved(200);
            }}
          >
            <Minus />
          </button>
        </div>
      )}
      {onLoop ? (
        <div
          data-map-control
          className='absolute top-7 left-7 flex max-w-[calc(100%-3.5rem)] cursor-default flex-wrap items-stretch border border-ink bg-paper text-sm'
        >
          {drawing ? (
            <>
              <p className='px-3.5 py-2' role='status'>
                {trail.length && cursor
                  ? 'Enter adds a corner. Return to the first to close.'
                  : 'Draw around the streets you like.'}
              </p>
              <button
                type='button'
                onClick={stopDrawing}
                className='border-l border-line px-3.5 py-2 hover:bg-moss-wash'
              >
                Cancel
              </button>
            </>
          ) : loop ? (
            <>
              <button
                type='button'
                onClick={() => onLoop(null)}
                className='px-3.5 py-2 text-brick hover:bg-brick-wash'
              >
                Remove the loop
              </button>
              <button
                type='button'
                onClick={() => {
                  setDrawing(true);
                  root.current?.focus();
                }}
                className='border-l border-line px-3.5 py-2 hover:bg-moss-wash'
              >
                Draw again
              </button>
            </>
          ) : (
            <button
              type='button'
              onClick={() => {
                setDrawing(true);
                root.current?.focus();
              }}
              className='flex items-center gap-2 px-3.5 py-2 hover:bg-moss-wash'
            >
              <Loop />
              Draw a loop
            </button>
          )}
        </div>
      ) : null}
      {overlay}
    </div>
  );
}

const STEPS = [20, 50, 100, 200];

/** The sheet's edge: a ruled frame with coordinates, and a scale bar. */
function Graticule({
  size,
  box,
  scale
}: {
  size: { w: number; h: number };
  box: Box;
  scale: number;
}) {
  const step = STEPS.find((s) => s * scale > 70) ?? 200;
  const marks = (from: number, to: number) => {
    const out: number[] = [];
    for (let v = Math.ceil(from / step) * step; v <= to; v += step) out.push(v);
    return out;
  };
  const x = (v: number) => (v - box.x0) * scale;
  const y = (v: number) => (v - box.y0) * scale;
  const F = 16;
  const grid = (v: number) =>
    ((v * MAP.metersPerUnit) / 1000 + 40).toFixed(step < 200 ? 2 : 1);
  const meters = step * MAP.metersPerUnit;
  const bar = step * scale;
  return (
    <svg
      width={size.w}
      height={size.h}
      className='pointer-events-none absolute inset-0 text-[10px] tabular-nums'
      aria-hidden
    >
      <path
        d={`M0 0H${size.w}V${size.h}H0ZM${F} ${F}V${size.h - F}H${size.w - F}V${F}Z`}
        fill='var(--chalk)'
      />
      <rect
        x={F}
        y={F}
        width={size.w - 2 * F}
        height={size.h - 2 * F}
        fill='none'
        stroke='var(--ink)'
      />
      {marks(box.x0, box.x1).map((v) =>
        x(v) > F + 4 && x(v) < size.w - F - 4 ? (
          <g key={`x${v}`}>
            <path
              d={`M${x(v)} ${F}v5M${x(v)} ${size.h - F}v-5`}
              stroke='var(--ink)'
            />
            <text x={x(v)} y={11.5} textAnchor='middle' fill='var(--ink-soft)'>
              {grid(v)}
            </text>
          </g>
        ) : null
      )}
      {marks(box.y0, box.y1).map((v) =>
        y(v) > F + 4 && y(v) < size.h - F - 4 ? (
          <g key={`y${v}`}>
            <path
              d={`M${F} ${y(v)}h5M${size.w - F} ${y(v)}h-5`}
              stroke='var(--ink)'
            />
            <text
              transform={`translate(11.5 ${y(v)}) rotate(-90)`}
              textAnchor='middle'
              fill='var(--ink-soft)'
            >
              {grid(MAP.height - v)}
            </text>
          </g>
        ) : null
      )}
      <g
        transform={`translate(${F + 14} ${size.h - F - 14})`}
        style={{ paintOrder: 'stroke' }}
      >
        <path d={`M0 0H${bar}`} stroke='var(--ink)' strokeWidth='3.6' />
        <path
          d={`M${bar / 4} 0h${bar / 4}M${(bar * 3) / 4} 0h${bar / 4 - 1}`}
          stroke='var(--chalk)'
          strokeWidth='1.8'
        />
        <text
          y={-7}
          fill='var(--ink)'
          stroke='var(--chalk)'
          strokeWidth='3'
          className='text-[11px]'
        >
          {meters >= 1000 ? `${meters / 1000} km` : `${meters} m`}
        </text>
      </g>
    </svg>
  );
}
