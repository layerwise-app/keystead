import type * as React from 'react';
import { cn } from '~/lib/utils';

const field =
  'w-full border border-input bg-paper px-3 text-base text-ink transition-colors placeholder:text-soft hover:border-ink focus-visible:border-ink focus-visible:outline-offset-0 disabled:opacity-60 aria-invalid:border-brick md:text-sm';

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      data-slot='input'
      className={cn(field, 'h-11 read-only:bg-transparent', className)}
      {...props}
    />
  );
}

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(field, 'min-h-24 resize-y py-2.5 leading-normal read-only:bg-transparent', className)}
      {...props}
    />
  );
}

/** The browser's own menu: it works the same on a phone and by keyboard. */
function Select({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot='select'
      className={cn(
        field,
        'ks-select h-11 appearance-none pr-8',
        className
      )}
      {...props}
    />
  );
}

export { Input, Select, Textarea };
