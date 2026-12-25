/**
 * The home whose picture travels between the list and its page. Set when a
 * card is opened, and read again on the way back so the picture returns to
 * the card it came from.
 */
let slug: string | null = null;
let clicked = false;
const listeners = new Set<() => void>();

export const lastHome = {
  get: () => slug,
  /** Whether the visitor opened it from a card, so there is a way back. */
  wasClicked: (value: string) => clicked && slug === value,
  set: (value: string | null, fromCard = true) => {
    slug = value;
    clicked = fromCard;
    for (const listener of listeners) listener();
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
};
