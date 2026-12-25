import { DropdownMenu as Primitive } from 'radix-ui';
import type * as React from 'react';
import { cn } from '~/lib/utils';

const DropdownMenu = Primitive.Root;
const DropdownMenuTrigger = Primitive.Trigger;

function DropdownMenuContent({
  className,
  align = 'end',
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'z-50 min-w-48 border border-ink bg-paper py-1.5 text-sm text-ink duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0',
          className
        )}
        {...props}
      />
    </Primitive.Portal>
  );
}

function DropdownMenuItem({
  className,
  destructive,
  ...props
}: React.ComponentProps<typeof Primitive.Item> & { destructive?: boolean }) {
  return (
    <Primitive.Item
      className={cn(
        'flex cursor-pointer items-center gap-2 px-4 py-2 outline-none select-none focus:bg-moss-wash data-disabled:pointer-events-none data-disabled:opacity-45',
        destructive && 'text-brick focus:bg-brick-wash',
        className
      )}
      {...props}
    />
  );
}

const DropdownMenuSeparator = () => (
  <Primitive.Separator className='my-1.5 h-px bg-line' />
);

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
};
