import { useId, type ReactNode } from 'react';
import type { FieldErrors } from '~/lib/forms';
import { cn } from '~/lib/utils';
import { Input, Textarea } from '~/components/ui/input';

/** A labelled field that names its mistake next to it. */
export function Field({
  label,
  name,
  errors,
  optional = false,
  multiline = false,
  className,
  ...props
}: {
  label: string;
  name: string;
  errors?: FieldErrors;
  optional?: boolean;
  multiline?: boolean;
  className?: string;
  type?: string;
  autoComplete?: string;
  inputMode?: 'tel' | 'email' | 'numeric';
  defaultValue?: string;
  placeholder?: string;
  rows?: number;
}) {
  const id = useId();
  const error = errors?.[name];
  const shared = {
    id,
    name,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}e` : undefined
  };
  return (
    <div className={className}>
      <label htmlFor={id} className='mb-1.5 block text-sm'>
        {label}
        {optional ? <span className='text-soft'> (optional)</span> : null}
      </label>
      {multiline ? (
        <Textarea {...shared} {...props} />
      ) : (
        <Input {...shared} {...props} />
      )}
      {error ? (
        <p id={`${id}e`} className='mt-1.5 text-sm text-brick'>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Takes the place of a sent form. It is shorter than the form was, so it brings
 * itself into view, and focus moves to it from the button that is gone.
 */
export const Sent = ({ children }: { children: ReactNode }) => (
  <div
    role='status'
    tabIndex={-1}
    ref={(node) => {
      if (!node) return;
      node.focus({ preventScroll: true });
      node.scrollIntoView({ block: 'center' });
    }}
    className='border-t-2 border-moss pt-5 outline-none'
  >
    {children}
  </div>
);

/** Invisible to people. Scripts that fill in every field give themselves away. */
export const Trap = () => (
  <div className='absolute -left-[9999px] size-px overflow-hidden' aria-hidden>
    <label>
      Website
      <input type='text' name='website' tabIndex={-1} autoComplete='off' />
    </label>
  </div>
);

export const FormError = ({ children }: { children: ReactNode }) =>
  children ? (
    <p
      role='alert'
      className='border-l-2 border-brick bg-brick-wash px-3 py-2 text-sm'
    >
      {children}
    </p>
  ) : null;

export const formValues = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Record<string, string>;

/** Puts the cursor in the first field that needs another look. */
export const focusError = (form: HTMLFormElement) =>
  requestAnimationFrame(() =>
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  );

export const PRIVACY =
  'I use your details to answer you and nothing else. Ask, and I delete them.';

export const Small = ({
  className,
  children
}: {
  className?: string;
  children: ReactNode;
}) => <p className={cn('text-xs text-soft', className)}>{children}</p>;
