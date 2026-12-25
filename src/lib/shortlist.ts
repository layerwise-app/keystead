import { useSyncExternalStore } from 'react';
import { config } from '~/config';

/** Saved homes and the comparison. They never leave this browser. */
type Lists = { saved: string[]; compare: string[] };
const KEY = 'keystead:lists';
const EMPTY: Lists = { saved: [], compare: [] };

let current: Lists = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const clean = (value: unknown, max: number) =>
  (Array.isArray(value) ? value : [])
    .filter((v): v is string => typeof v === 'string' && /^[a-z0-9-]+$/.test(v))
    .slice(0, max);

function load() {
  loaded = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    current = {
      saved: clean(raw.saved, 50),
      compare: clean(raw.compare, config.limits.compare)
    };
  } catch {
    current = EMPTY;
  }
}
function set(next: Lists) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private windows can refuse storage; the lists then last for the visit.
  }
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  if (!loaded) load();
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    load();
    listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
const snapshot = () => {
  if (!loaded) load();
  return current;
};

export const useLists = () =>
  useSyncExternalStore(subscribe, snapshot, () => EMPTY);

export function toggleSaved(slug: string): boolean {
  const on = !snapshot().saved.includes(slug);
  set({
    ...current,
    saved: on
      ? [slug, ...current.saved].slice(0, 50)
      : current.saved.filter((s) => s !== slug)
  });
  return on;
}

/** Returns false when the comparison is already full. */
export function toggleCompare(slug: string): boolean {
  const { compare } = snapshot();
  if (compare.includes(slug)) {
    set({ ...current, compare: compare.filter((s) => s !== slug) });
    return true;
  }
  if (compare.length >= config.limits.compare) return false;
  set({ ...current, compare: [...compare, slug] });
  return true;
}

export const setLists = (next: Partial<Lists>) =>
  set({ ...snapshot(), ...next });
