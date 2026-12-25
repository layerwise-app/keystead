import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type * as React from 'react';
import { cn } from '~/lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 border font-medium whitespace-nowrap transition-colors duration-150 select-none disabled:pointer-events-none disabled:opacity-45 aria-disabled:opacity-45',
  {
    variants: {
      variant: {
        default:
          'border-moss bg-moss text-white hover:border-moss-deep hover:bg-moss-deep',
        outline:
          'border-ink/45 bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-chalk',
        quiet:
          'border-line bg-paper text-ink hover:border-ink aria-expanded:border-ink aria-pressed:border-moss aria-pressed:bg-moss-wash aria-pressed:text-moss-deep',
        ghost: 'border-transparent text-ink hover:bg-ink/6',
        destructive:
          'border-brick bg-transparent text-brick hover:bg-brick hover:text-white',
        link: 'border-transparent px-0! underline decoration-current/35 decoration-1 underline-offset-4 hover:decoration-current'
      },
      size: {
        default: 'h-11 px-5 text-sm',
        sm: 'h-9 px-3.5 text-sm',
        xs: 'h-7 px-2.5 text-xs',
        lg: 'h-13 px-7 text-base',
        icon: 'size-11',
        'icon-sm': 'size-9'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  type,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      data-slot='button'
      type={asChild ? type : (type ?? 'button')}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
