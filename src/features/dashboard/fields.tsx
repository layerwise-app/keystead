import { useId, type ReactNode } from 'react';
import { cn } from '~/lib/utils';
import { Input, Textarea } from '~/components/ui/input';

export function Row({
  label,
  hint,
  children,
  className
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className='mb-1 block text-xs text-soft'>
        {label}
      </label>
      {children(id)}
      {hint ? <p className='mt-1 text-xs text-soft'>{hint}</p> : null}
    </div>
  );
}

const SIZE = 'h-9 px-2.5';

export function Text({
  label,
  value,
  onChange,
  hint,
  className,
  rows,
  max,
  placeholder
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
  className?: string;
  rows?: number;
  max?: number;
  placeholder?: string;
}) {
  return (
    <Row label={label} hint={hint} className={className}>
      {(id) =>
        rows ? (
          <Textarea
            id={id}
            rows={rows}
            value={value}
            maxLength={max}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <Input
            id={id}
            value={value}
            maxLength={max}
            placeholder={placeholder}
            className={SIZE}
            onChange={(e) => onChange(e.target.value)}
          />
        )
      }
    </Row>
  );
}

export function Num({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  suffix,
  hideLabel,
  className
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  step?: number;
  min?: number;
  suffix?: string;
  hideLabel?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={cn('mb-1 block text-xs text-soft', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      <div className='relative'>
        <Input
          id={id}
          type='number'
          inputMode='decimal'
          min={min}
          step={step}
          value={value ?? ''}
          className={cn(
            SIZE,
            'figures [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none',
            suffix && 'pr-9'
          )}
          onChange={(e) =>
            onChange(e.target.value === '' ? null : e.target.valueAsNumber)
          }
        />
        {suffix ? (
          <span className='pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-soft'>
            {suffix}
          </span>
        ) : null}
      </div>
    </div>
  );
}
export const compact = SIZE;
