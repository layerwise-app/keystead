const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(value)
  );
  return hex(new Uint8Array(digest));
}

/** 128 random bits as 32 hex characters. */
export const randomToken = () =>
  hex(crypto.getRandomValues(new Uint8Array(16)));

export const isToken = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{32}$/.test(value);
