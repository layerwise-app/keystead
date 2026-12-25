import { memo } from 'react';
import {
  BASIN,
  BEACH,
  BLOCKS,
  CONTOURS,
  LAND,
  PARKS,
  QUARTERS,
  QUAYS,
  RIVER,
  ROADS,
  ROADS_OUT
} from '~/data/map';
import { smooth } from '~/lib/geo';

// The coast and the roads carry on past the edge of the surveyed sheet, so
// the window can be any shape.
const COAST = LAND.replace('M232 -20', 'M150 -900C196 -560 252 -200 232 -20')
  .replace('L1020 -20Z', 'C1130 722 1360 690 1900 760L1900 -900Z');
const parkPath = Object.fromEntries(
  PARKS.map((park) => [park.name, smooth(park.points)])
);
const quarterPath = Object.fromEntries(
  QUARTERS.map((q) => [q.id, smooth(q.points)])
);

/** Port Verrin itself: coast, water, parks, blocks and roads. */
export const Terrain = memo(function Terrain({
  highlight
}: {
  /** Quarters to tint. */
  highlight?: string[];
}) {
  return (
    <>
      {/* Soundings: the same coast, stepping out into deeper water. */}
      {[58, 38, 20].map((width, i) => (
        <path
          key={width}
          d={COAST}
          fill='none'
          stroke={`color-mix(in srgb, var(--paper) ${[22, 42, 66][i]}%, var(--water))`}
          strokeWidth={width}
          strokeLinejoin='round'
        />
      ))}
      <path
        d={COAST}
        fill='var(--chalk)'
        stroke='var(--ink)'
        strokeWidth='1.1'
        vectorEffect='non-scaling-stroke'
      />
      <g
        fill='none'
        stroke='var(--ink)'
        strokeOpacity='0.13'
        strokeWidth='0.8'
      >
        {CONTOURS.map((d) => (
          <path key={d.slice(0, 24)} d={d} vectorEffect='non-scaling-stroke' />
        ))}
      </g>
      <path d={BEACH} fill='none' stroke='var(--paper)' strokeWidth='9' />
      <path
        d={BEACH}
        fill='none'
        stroke='var(--ink)'
        strokeOpacity='0.55'
        strokeWidth='1.4'
        strokeDasharray='0.4 4'
        strokeLinecap='round'
      />
      {PARKS.map((park) => (
        <path
          key={park.name}
          d={parkPath[park.name]}
          fill='color-mix(in srgb, var(--moss) 24%, var(--chalk))'
        />
      ))}
      {highlight
        ? QUARTERS.filter((q) => highlight.includes(q.id)).map((q) => (
            <path
              key={q.id}
              d={quarterPath[q.id]}
              fill='var(--brick)'
              fillOpacity='0.13'
              stroke='var(--brick)'
              strokeWidth='1.2'
              vectorEffect='non-scaling-stroke'
            />
          ))
        : null}
      {BLOCKS.map((q) => (
        <path
          key={q.id}
          d={q.d}
          fill='color-mix(in srgb, var(--ink) 13%, var(--chalk))'
        />
      ))}
      {/* River and basin sit over the blocks so banks stay clean. */}
      <path
        d={`M820 -900C800 -400 770 -120 742 -10${RIVER.slice(RIVER.indexOf('C'))}`}
        fill='none'
        stroke='var(--ink)'
        strokeWidth='13'
        strokeLinecap='round'
      />
      <path
        d={`M820 -900C800 -400 770 -120 742 -10${RIVER.slice(RIVER.indexOf('C'))}`}
        fill='none'
        stroke='var(--water)'
        strokeWidth='11.4'
        strokeLinecap='round'
      />
      <path
        d={BASIN}
        fill='var(--water)'
        stroke='var(--ink)'
        strokeWidth='1.1'
        vectorEffect='non-scaling-stroke'
      />
      <g fill='none' strokeLinejoin='round' strokeLinecap='round'>
        {ROADS_OUT.map((d) => (
          <path
            key={d}
            d={d}
            stroke='color-mix(in srgb, var(--ink) 42%, var(--chalk))'
            strokeWidth='5'
          />
        ))}
        {ROADS_OUT.map((d) => (
          <path key={d} d={d} stroke='var(--paper)' strokeWidth='3.7' />
        ))}
        {ROADS.map((r) => (
          <path
            key={r.name}
            d={r.d}
            stroke='color-mix(in srgb, var(--ink) 42%, var(--chalk))'
            strokeWidth={r.wide ? 7 : 5}
          />
        ))}
        {ROADS.map((r) => (
          <path
            key={r.name}
            d={r.d}
            stroke='var(--paper)'
            strokeWidth={r.wide ? 5.6 : 3.7}
          />
        ))}
      </g>
      <g
        fill='none'
        stroke='var(--ink)'
        strokeWidth='2'
        strokeLinecap='square'
      >
        {QUAYS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </>
  );
});
