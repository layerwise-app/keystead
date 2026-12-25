import type { SVGProps } from 'react';

// The few marks this site needs, drawn with one 1.3 px pen.
const Icon = ({ children, ...props }: SVGProps<SVGSVGElement>) => (
  <svg
    viewBox='0 0 20 20'
    fill='none'
    stroke='currentColor'
    strokeWidth='1.3'
    width='20'
    height='20'
    aria-hidden
    {...props}
  >
    {children}
  </svg>
);

export const SaveMark = ({ on, ...props }: { on?: boolean } & SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path
      d='M5.5 3.5h9v13L10 12.8l-4.5 3.7z'
      fill={on ? 'currentColor' : 'none'}
    />
  </Icon>
);
export const ArrowLeft = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d='M17 10H3.5M9 4.5L3.5 10 9 15.5' />
  </Icon>
);
export const ArrowRight = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d='M3 10h13.5M11 4.5l5.5 5.5-5.5 5.5' />
  </Icon>
);
export const Cross = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d='M4.5 4.5l11 11M15.5 4.5l-11 11' />
  </Icon>
);
export const Chevron = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d='M5 7.5l5 5 5-5' />
  </Icon>
);
export const Plus = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d='M10 3.5v13M3.5 10h13' />
  </Icon>
);
export const Minus = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path d='M3.5 10h13' />
  </Icon>
);
export const Loop = (props: SVGProps<SVGSVGElement>) => (
  <Icon {...props}>
    <path
      d='M4 11c-1.5-5 3-7.5 7-7s6 3.5 5 7.5-5 5.5-8 4.5-2.5-3.5-.500-4.5'
      strokeDasharray='2.6 1.8'
    />
  </Icon>
);
