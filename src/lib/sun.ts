import { bearing } from './format';
import type { Opening, Point, Room } from './types';

export const SEASONS = {
  june: { label: 'June', tilt: 23.44 },
  spring: { label: 'March, September', tilt: 0 },
  december: { label: 'December', tilt: -23.44 }
} as const;
export type Season = keyof typeof SEASONS;

const RAD = Math.PI / 180;

export type Sun = {
  /** Degrees above the horizon. */
  height: number;
  /** Degrees clockwise from north. */
  direction: number;
};

/** Where the sun stands at an hour of solar time. */
export function sunAt(hour: number, season: Season, latitude: number): Sun {
  const tilt = SEASONS[season].tilt * RAD;
  const lat = latitude * RAD;
  const turn = (hour - 12) * 15 * RAD;
  const height = Math.asin(
    Math.sin(lat) * Math.sin(tilt) +
      Math.cos(lat) * Math.cos(tilt) * Math.cos(turn)
  );
  const direction =
    Math.atan2(
      Math.sin(turn),
      Math.cos(turn) * Math.sin(lat) - Math.tan(tilt) * Math.cos(lat)
    ) /
      RAD +
    180;
  return { height: height / RAD, direction: (direction + 360) % 360 };
}

/** Sunrise and sunset, in hours of solar time. */
export function daylight(season: Season, latitude: number): [number, number] {
  const half =
    Math.acos(
      -Math.tan(latitude * RAD) * Math.tan(SEASONS[season].tilt * RAD)
    ) /
    RAD /
    15;
  return [12 - half, 12 + half];
}

/** The angle between the sun and straight out of a window: under 90 is lit. */
const off = (opening: Opening, sun: Sun, north: number) => {
  const d = Math.abs(sun.direction - bearing(opening.side, north)) % 360;
  return d > 180 ? 360 - d : d;
};

const LOW = 3; // Below this the neighbors are in the way.
export const isLit = (room: Room, sun: Sun, north: number) =>
  sun.height > LOW &&
  (room.outdoor || room.windows.some((w) => off(w, sun, north) < 82));

/** The hours sun comes through a room's windows, like `[[7.5, 11.2]]`. */
export function sunHours(
  room: Room,
  season: Season,
  latitude: number,
  north: number
): [number, number][] {
  const out: [number, number][] = [];
  for (let hour = 4; hour <= 21; hour += 0.25) {
    if (!isLit(room, sunAt(hour, season, latitude), north)) continue;
    const last = out.at(-1);
    if (last && hour - last[1] < 0.3) last[1] = hour;
    else out.push([hour, hour]);
  }
  return out.filter(([a, b]) => b - a >= 0.5);
}

export const clock = (hour: number) => {
  const minutes = Math.round(hour * 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
};

/** How wide openings are drawn when the plan doesn't say. */
export const openingWidth = (room: Room, o: Opening, fallback: number) =>
  Math.min(o.w ?? fallback, wallLength(room, o) * 0.96);
const wallLength = (room: Room, o: Opening) =>
  o.side === 'u' || o.side === 'd' ? room.w : room.d;

/** The two ends of an opening on the plan. */
export function ends(room: Room, o: Opening, width: number): [Point, Point] {
  const length = wallLength(room, o);
  const mid = Math.min(
    length - width / 2,
    Math.max(width / 2, o.at * length)
  );
  const a = mid - width / 2;
  const b = mid + width / 2;
  if (o.side === 'u')
    return [
      { x: room.x + a, y: room.y },
      { x: room.x + b, y: room.y }
    ];
  if (o.side === 'd')
    return [
      { x: room.x + a, y: room.y + room.d },
      { x: room.x + b, y: room.y + room.d }
    ];
  if (o.side === 'l')
    return [
      { x: room.x, y: room.y + a },
      { x: room.x, y: room.y + b }
    ];
  return [
    { x: room.x + room.w, y: room.y + a },
    { x: room.x + room.w, y: room.y + b }
  ];
}

/** The patches of light on a room's floor: one slanted shape per window. */
export function patches(room: Room, sun: Sun, north: number): Point[][] {
  if (sun.height <= LOW || room.outdoor) return [];
  const away = (sun.direction + north + 180) * RAD;
  const reach = Math.min(9, 2.2 / Math.tan(sun.height * RAD));
  const dx = Math.sin(away) * reach;
  const dy = -Math.cos(away) * reach;
  return room.windows
    .filter((w) => off(w, sun, north) < 82)
    .map((w) => {
      const [a, b] = ends(room, w, openingWidth(room, w, 1.2));
      return [
        a,
        b,
        { x: b.x + dx, y: b.y + dy },
        { x: a.x + dx, y: a.y + dy }
      ];
    });
}
