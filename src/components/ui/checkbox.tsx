import type * as React from 'react';
import { cn } from '~/lib/utils';

/** A native checkbox, drawn as a box on a form. */
function Checkbox({
  className,
  ...props
}: Omit<React.ComponentProps<'input'>, 'type'>) {
  return (
    <input
      type='checkbox'
      data-slot='checkbox'
      className={cn(
        'ks-check size-4.5 shrink-0 cursor-pointer appearance-none border border-input bg-paper transition-colors checked:border-moss checked:bg-moss hover:border-ink disabled:cursor-default disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

export { Checkbox };
