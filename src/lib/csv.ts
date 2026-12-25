import { formatDate, formatWall } from './format';
import type { PersonRow } from './types';

/**
 * A value that starts like a formula gets an apostrophe in front, so a
 * spreadsheet shows it instead of running it.
 */
export function csvCell(value: string): string {
  const safe = /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) || safe !== value
    ? `"${safe.replaceAll('"', '""')}"`
    : safe;
}

export function peopleCsv(people: PersonRow[]): string {
  const rows = [
    [
      'Received',
      'Name',
      'Email',
      'Phone',
      'Kind',
      'Home',
      'Stage',
      'Viewing',
      'Viewing status',
      'Next step',
      'Next step on',
      'Message',
      'Details',
      'Notes'
    ],
    ...people.map((p) => [
      formatDate(p.createdAt),
      p.name,
      p.email,
      p.phone,
      p.kind,
      p.home?.title ?? '',
      p.stage,
      p.viewing ? formatWall(p.viewing.startsAt) : '',
      p.viewing?.status ?? '',
      p.nextStep,
      p.nextStepOn,
      p.message,
      Object.entries(p.details)
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; '),
      p.notes.map((n) => n.body).join(' | ')
    ])
  ];
  return `\ufeff${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}
