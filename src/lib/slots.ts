import { config } from '~/config';
import { addDays, addMinutes, toWall, weekday } from './time';
import type { DayOff, Hours } from './types';

export type SlotDay = { day: string; times: string[] };

/**
 * Open 30-minute times for one home. A home with hours of its own uses those
 * instead of the general ones; days off for every home always apply.
 */
export function openSlots(options: {
  listingId: string;
  hours: Pick<Hours, 'listingId' | 'weekday' | 'from' | 'to'>[];
  daysOff: Pick<DayOff, 'listingId' | 'date'>[];
  taken: Iterable<string>;
  now?: Date;
}): SlotDay[] {
  const { listingId, now = new Date() } = options;
  const { slotMinutes, bookingDays, noticeHours } = config.limits;
  const own = options.hours.filter((h) => h.listingId === listingId);
  const hours = own.length
    ? own
    : options.hours.filter((h) => h.listingId === null);
  const off = new Set(
    options.daysOff
      .filter((d) => d.listingId === null || d.listingId === listingId)
      .map((d) => d.date)
  );
  const taken = new Set(options.taken);
  const earliest = toWall(new Date(now.getTime() + noticeHours * 3_600_000));
  const first = toWall(now).slice(0, 10);
  const days: SlotDay[] = [];
  for (let i = 0; i <= bookingDays; i++) {
    const day = addDays(first, i);
    if (off.has(day)) continue;
    const times = new Set<string>();
    for (const h of hours) {
      if (h.weekday !== weekday(day)) continue;
      const end = `${day}T${h.to}`;
      let at = `${day}T${h.from}`;
      while (addMinutes(at, slotMinutes) <= end) {
        if (at >= earliest && !taken.has(at)) times.add(at);
        at = addMinutes(at, slotMinutes);
      }
    }
    if (times.size) days.push({ day, times: [...times].sort() });
  }
  return days;
}
