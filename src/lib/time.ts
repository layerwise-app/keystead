import { config } from '~/config';

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: config.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

/** A moment as wall time in the city: `2026-05-04T10:30`. */
export function toWall(date: Date): string {
  const p = Object.fromEntries(
    parts.formatToParts(date).map((part) => [part.type, part.value])
  );
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Wall time in the city as a moment, across daylight saving changes. */
export function fromWall(local: string): Date {
  const guess = Date.parse(`${local}:00Z`);
  let at = guess;
  for (let i = 0; i < 3; i++)
    at += guess - Date.parse(`${toWall(new Date(at))}:00Z`);
  return new Date(at);
}

export const today = (now = new Date()) => toWall(now).slice(0, 10);

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
export const weekday = (day: string) =>
  new Date(`${day}T00:00:00Z`).getUTCDay();

export function addMinutes(local: string, minutes: number): string {
  return new Date(Date.parse(`${local}:00Z`) + minutes * 60_000)
    .toISOString()
    .slice(0, 16);
}
