/** A comma-separated list of homes from the address bar. */
export function readSlugs(value: unknown, max: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const slugs = [...new Set(value.split(','))].filter((s) =>
    /^[a-z0-9-]{1,80}$/.test(s)
  );
  return slugs.length ? slugs.slice(0, max).join(',') : undefined;
}
