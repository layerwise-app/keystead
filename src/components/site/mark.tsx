import type { SVGProps } from 'react';

/**
 * A K read as a floor plan: a wall, a door swinging open, and a second wall.
 * The same shape as `public/logo.svg`, for light backgrounds.
 */
export const Mark = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox='10 5 49 52' fill='currentColor' aria-hidden {...props}>
    <path d='M12 8h10v48H12z' />
    <path
      d='M22 33 46.76 5.5a37 37 0 0 1 10.01 14.85z'
      fill='var(--brick)'
    />
    <path d='M22 33h12.5L54 56H40.5z' />
  </svg>
);
