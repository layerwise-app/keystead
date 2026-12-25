import { config } from '~/config';

export type FieldErrors = Record<string, string>;
export type FormResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; errors: FieldErrors };

const EMAIL = /^[^\s@<>()",;:\\]{1,64}@[^\s@<>()",;:\\]{1,190}\.[^\s@.]{2,24}$/;

const text = (value: unknown, max: number) =>
  typeof value === 'string'
    ? // Control characters have no place in names, subjects or CSV files.
      value.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max)
    : '';

export type Person = {
  name: string;
  email: string;
  phone: string;
  message: string;
};

export function readPerson(
  raw: Record<string, unknown>,
  messageRequired: boolean
): { person: Person; errors: FieldErrors } {
  const person = {
    name: text(raw.name, 120).replace(/\n/g, ' '),
    email: text(raw.email, 254).toLowerCase(),
    phone: text(raw.phone, 40).replace(/\n/g, ' '),
    message: text(raw.message, 3000)
  };
  const errors: FieldErrors = {};
  if (person.name.length < 2) errors.name = 'Please tell me your name.';
  if (!EMAIL.test(person.email))
    errors.email = 'This doesn’t look like an email address.';
  if (person.phone && !/^[+\d][\d\s().-]{5,}$/.test(person.phone))
    errors.phone = 'Use digits, spaces and a leading + only.';
  if (messageRequired && person.message.length < 10)
    errors.message = 'A sentence or two helps me answer properly.';
  return { person, errors };
}

/** People don't see this field; scripts fill it in. */
export const isBot = (raw: Record<string, unknown>) =>
  typeof raw.website === 'string' && raw.website.trim() !== '';

export const readText = text;

export const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export const tooMany = {
  ok: false as const,
  errors: {
    form: `You have sent several forms this hour. Please call me on ${config.agent.phone} instead.`
  }
};
