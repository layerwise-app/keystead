import {
  distanceToLine,
  inPolygon,
  smooth,
  type Box
} from '~/lib/geo';
import type { Point } from '~/lib/types';

/**
 * Port Verrin, drawn for this site. The map is 1000 × 760 units and one unit
 * is five meters, so the sheet covers 5 by 3.8 kilometers.
 */
export const MAP = { width: 1000, height: 760, metersPerUnit: 5 };
/** With room on the right, so prices at the edge of town aren't cut off. */
export const FULL_VIEW: Box = {
  x0: 0,
  y0: 0,
  x1: MAP.width + 45,
  y1: MAP.height
};

const pts = (value: string): Point[] =>
  value.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number);
    return { x: x!, y: y! };
  });

export const LAND =
  'M232 -20C214 52 176 84 182 138C188 186 142 214 120 262C98 312 104 352 140 372C182 394 214 372 248 392C286 414 300 448 338 462L352 450L372 466L360 482C392 512 404 548 440 572C500 612 566 590 634 598C720 608 776 652 852 650C912 648 952 664 1020 690L1020 -20Z';

export const BASIN = 'M336 462L366 414L428 398L458 434L414 482L374 494Z';
const BASIN_POINTS = pts('330,470 362,406 430,390 466,434 418,490 372,502');

export const RIVER =
  'M742 -10C720 70 640 96 628 160C616 222 560 232 528 286C500 332 466 356 436 410';
const RIVER_POINTS = pts(
  '742,0 716,60 660,104 632,150 622,190 590,228 550,256 528,286 500,326 464,364 436,410'
);

/** Breakwaters and quays, drawn as lines over the water. */
export const QUAYS = [
  'M338 462L318 486L330 508',
  'M360 482L346 512',
  'M392 408L402 436',
  'M416 402L426 428'
];

export const BEACH = 'M446 576C504 612 566 592 634 600C716 610 770 650 846 652';

export const PARKS: { name: string; label: Point; points: Point[] }[] = [
  {
    name: 'Lantern Head',
    label: { x: 146, y: 316 },
    points: pts('118,268 158,262 182,296 176,338 192,366 150,370 112,346 108,300')
  },
  {
    name: 'Weir Meadow',
    label: { x: 566, y: 186 },
    points: pts('546,140 604,148 606,196 584,220 548,240 522,222 530,176')
  },
  {
    name: 'Assembly Green',
    label: { x: 632, y: 352 },
    points: pts('604,322 664,318 672,372 640,392 600,380')
  },
  {
    name: 'Physic Garden',
    label: { x: 322, y: 158 },
    points: pts('296,134 346,130 356,166 336,188 292,182')
  },
  {
    name: 'Fallow Wood',
    label: { x: 902, y: 128 },
    points: pts('842,72 930,56 984,90 976,176 908,204 850,170')
  },
  {
    name: 'Dune Walk',
    label: { x: 716, y: 580 },
    points: pts('640,566 700,558 780,592 838,618 836,642 770,628 700,602 640,594')
  }
];

type Quarter = {
  id: string;
  name: string;
  label: Point;
  points: Point[];
  /** How its streets run. */
  grid: { angle: number; w: number; h: number; gap: number; keep: number };
};

export const QUARTERS: Quarter[] = [
  {
    id: 'lantern-hill',
    name: 'Lantern Hill',
    label: { x: 226, y: 292 },
    points: pts('126,258 188,212 262,232 300,300 292,388 250,384 200,372 146,366 112,330'),
    grid: { angle: 24, w: 14, h: 9, gap: 3.4, keep: 0.95 }
  },
  {
    id: 'ropewalk',
    name: 'Ropewalk',
    label: { x: 354, y: 330 },
    points: pts('262,232 352,228 420,298 432,392 366,402 334,452 292,388 300,300'),
    grid: { angle: -12, w: 13, h: 8.4, gap: 3.2, keep: 0.98 }
  },
  {
    id: 'weir-end',
    name: 'Weir End',
    label: { x: 470, y: 206 },
    points: pts('352,228 398,148 520,118 618,146 604,224 526,280 470,344 434,394 420,298'),
    grid: { angle: -38, w: 17, h: 10, gap: 4, keep: 0.96 }
  },
  {
    id: 'tollgate',
    name: 'Tollgate',
    label: { x: 566, y: 408 },
    points: pts('470,372 544,300 622,232 720,238 740,380 680,468 560,476 462,438'),
    grid: { angle: 8, w: 18, h: 11, gap: 4.6, keep: 0.97 }
  },
  {
    id: 'sandmartin-bay',
    name: 'Sandmartin Bay',
    label: { x: 598, y: 530 },
    points: pts('410,494 460,438 560,476 680,468 790,500 850,638 760,616 634,582 520,588 444,560'),
    grid: { angle: 10, w: 15, h: 9, gap: 4.6, keep: 0.92 }
  },
  {
    id: 'orchard-bank',
    name: 'Orchard Bank',
    label: { x: 300, y: 78 },
    points: pts('192,136 246,6 398,6 398,148 352,228 262,232 188,212'),
    grid: { angle: 16, w: 15, h: 9, gap: 5.4, keep: 0.9 }
  },
  {
    id: 'upper-fallow',
    name: 'Upper Fallow',
    label: { x: 836, y: 316 },
    points: pts('660,108 742,20 992,6 992,560 868,560 790,500 740,380 720,238 634,226 646,150'),
    grid: { angle: -7, w: 25, h: 16, gap: 7, keep: 0.72 }
  }
];

export const ROADS: { name: string; d: string; line: Point[]; wide?: boolean }[] =
  [
    road('Harbour Road', '248,384 300,404 344,420 372,396 440,382 470,380 560,398 700,392 760,404 1010,420', true),
    road('Orchard Rise', '236,-10 262,70 270,150 262,232 292,310 344,420'),
    road('Tollgate Avenue', '398,10 408,120 440,214 520,296 552,398 548,480 520,588', true),
    road('Fallow Lane', '552,398 640,300 716,236 800,206 900,220 1010,196'),
    road('Strand', '420,520 470,528 560,560 650,556 760,586 840,628 1010,640')
  ];

function road(name: string, value: string, wide = false) {
  const line = pts(value);
  // A gentle curve through the middles, straight at both ends.
  let d = `M${line[0]!.x} ${line[0]!.y}`;
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i]!;
    const q = line[i + 1]!;
    const last = i === line.length - 2;
    d += `Q${p.x} ${p.y} ${last ? q.x : (p.x + q.x) / 2} ${last ? q.y : (p.y + q.y) / 2}`;
  }
  return { name, d, line, wide };
}

/** Streets that carry a home's address, named once the map is close enough. */
export const STREETS: { name: string; x: number; y: number; angle: number }[] =
  [
    { name: 'Chandlers Stair', x: 344, y: 372, angle: -12 },
    { name: 'Oven Lane', x: 318, y: 292, angle: -12 },
    { name: 'Netmakers Row', x: 392, y: 344, angle: 78 },
    { name: 'Lampwick Street', x: 246, y: 262, angle: 24 },
    { name: 'Signal Steps', x: 214, y: 330, angle: 24 },
    { name: 'Millrace', x: 474, y: 262, angle: -38 },
    { name: 'Dye House Lane', x: 440, y: 176, angle: -38 },
    { name: 'Exchange Place', x: 610, y: 272, angle: 8 },
    { name: 'Assembly Street', x: 682, y: 338, angle: 98 },
    { name: 'Customs Walk', x: 512, y: 432, angle: 8 },
    { name: 'Pebble Road', x: 520, y: 504, angle: 10 },
    { name: 'Tern Close', x: 666, y: 516, angle: 10 },
    { name: 'Quince Street', x: 338, y: 58, angle: 16 },
    { name: 'Belvedere Road', x: 232, y: 176, angle: 16 },
    { name: 'Drovers Way', x: 826, y: 268, angle: -7 },
    { name: 'Beacon Track', x: 890, y: 474, angle: -7 }
  ];

export const PLACES: { name: string; x: number; y: number }[] = [
  { name: 'Lighthouse', x: 118, y: 318 },
  { name: 'Fish market', x: 356, y: 398 },
  { name: 'Station', x: 700, y: 432 },
  { name: 'Ferry', x: 398, y: 470 }
];

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** The city's blocks: each quarter's own grid, cut around water and roads. */
function drawBlocks(quarter: Quarter): string {
  const { angle, w, h, gap, keep } = quarter.grid;
  const rad = (angle * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const { x: cx, y: cy } = quarter.label;
  const random = seeded(quarter.name.length * 977 + w);
  const turn = (u: number, v: number): Point => ({
    x: cx + u * cos - v * sin,
    y: cy + u * sin + v * cos
  });
  const clear = (p: Point) =>
    inPolygon(p, quarter.points) &&
    distanceToLine(p, RIVER_POINTS) > 11 &&
    !inPolygon(p, BASIN_POINTS) &&
    ROADS.every((r) => distanceToLine(p, r.line) > (r.wide ? 5 : 4)) &&
    PARKS.every((park) => !inPolygon(p, park.points));
  let d = '';
  for (let row = -30; row <= 30; row++) {
    for (let col = -24; col <= 24; col++) {
      const shift = row % 3 === 0 ? w * 0.4 : 0;
      const u = col * (w + gap) + shift;
      const v = row * (h + gap);
      const drop = random() > keep;
      const halves = random() < 0.3;
      if (drop) continue;
      const spans = halves
        ? [
            [u, w * 0.46],
            [u + w * 0.54, w * 0.46]
          ]
        : [[u, w]];
      for (const [left, wide] of spans) {
        const corners = [
          turn(left!, v),
          turn(left! + wide!, v),
          turn(left! + wide!, v + h),
          turn(left!, v + h)
        ];
        if (!corners.every(clear)) continue;
        d += corners
          .map(
            (p, i) =>
              `${i ? 'L' : 'M'}${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`
          )
          .join('');
        d += 'Z';
      }
    }
  }
  return d;
}

export const BLOCKS = QUARTERS.map((q) => ({ id: q.id, d: drawBlocks(q) }));

function hill(cx: number, cy: number, rx: number, ry: number, rings: number) {
  return Array.from({ length: rings }, (_, ring) => {
    const scale = 1 - ring / (rings + 0.6);
    return smooth(
      Array.from({ length: 14 }, (__, i) => {
        const a = (i / 14) * Math.PI * 2;
        const wobble = 1 + 0.1 * Math.sin(a * 3 + cx) + 0.06 * Math.cos(a * 5);
        return {
          x: cx + Math.cos(a) * rx * scale * wobble,
          y: cy + Math.sin(a) * ry * scale * wobble
        };
      })
    );
  });
}

export const CONTOURS = [
  ...hill(196, 304, 74, 56, 4),
  ...hill(312, 96, 86, 74, 4),
  ...hill(884, 176, 150, 128, 6)
];

/** Where the roads go once they leave the surveyed sheet. */
export const ROADS_OUT = [
  'M236 -10C220 -90 260 -300 210 -900',
  'M398 10C390 -80 450 -300 420 -900',
  'M1010 420C1150 440 1400 380 1900 420',
  'M1010 196C1150 160 1400 190 1900 90',
  'M1010 640C1150 650 1400 600 1900 640'
];

/** Depths in meters, as a chart would give them. */
export const SOUNDINGS: { x: number; y: number; depth: string }[] = (
  '96,190,4 60,300,9 74,430,12 150,440,5 220,470,7 290,540,11 380,590,8 470,660,14 620,680,10 760,712,9 180,600,18 330,690,21 60,560,16 -60,380,19 540,740,17'
)
  .split(' ')
  .map((entry) => {
    const [x, y, depth] = entry.split(',');
    return { x: Number(x), y: Number(y), depth: depth! };
  });

export const quarterAt = (p: Point) =>
  QUARTERS.find((q) => inPolygon(p, q.points)) ?? null;
