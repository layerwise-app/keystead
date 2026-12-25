import { useId, type ReactNode } from 'react';
import { areaUnit, formatMoney, toDisplayArea, TYPE_LABEL } from '~/lib/format';
import {
  searchFeatures,
  searchTypes,
  split,
  type HomeSearch
} from '~/lib/search';
import {
  FEATURE_KEYS,
  FEATURES,
  HOME_TYPES,
  type Neighborhood
} from '~/lib/types';
import { cn } from '~/lib/utils';
import { Checkbox } from '~/components/ui/checkbox';
import { Select } from '~/components/ui/input';

export type Change = (patch: Partial<HomeSearch>) => void;
type FieldProps = { search: HomeSearch; onChange: Change };

const SALE = [150, 200, 250, 300, 400, 500, 650, 800, 1000, 1500].map(
  (n) => n * 1000
);
const RENT = [600, 800, 1000, 1250, 1500, 2000, 3000];
const SIZES = [30, 50, 70, 90, 120, 160];

const steps = (search: HomeSearch, own?: number) =>
  [
    ...new Set([
      ...(search.deal === 'rent'
        ? RENT
        : search.deal === 'sale'
          ? SALE
          : [...RENT, ...SALE]),
      ...(own ? [own] : [])
    ])
  ].sort((a, b) => a - b);

export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={className}>
      <legend className='sr-only'>{label}</legend>
      <div className='flex border border-input'>
        {options.map((o) => (
          <label
            key={o.value}
            className='relative flex h-10.5 flex-1 cursor-pointer items-center justify-center border-l border-line px-3 text-sm whitespace-nowrap transition-colors first:border-l-0 hover:bg-moss-wash has-checked:bg-moss has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink'
          >
            <input
              type='radio'
              name={name}
              className='sr-only'
              checked={o.value === value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const DealField = ({
  search,
  onChange,
  className
}: FieldProps & { className?: string }) => (
  <Choice
    label='Buy or rent'
    className={className}
    value={search.deal ?? 'any'}
    // A price in one market means little in the other.
    onChange={(deal) =>
      onChange({
        deal: deal === 'any' ? undefined : (deal as 'sale' | 'rent'),
        min: undefined,
        max: undefined
      })
    }
    options={[
      { value: 'any', label: 'All' },
      { value: 'sale', label: 'Buy' },
      { value: 'rent', label: 'Rent' }
    ]}
  />
);

export function PriceFields({ search, onChange }: FieldProps) {
  const id = useId();
  return (
    <div className='grid grid-cols-2 gap-3'>
      {(['min', 'max'] as const).map((key) => (
        <div key={key}>
          <label htmlFor={`${id}${key}`} className='mb-1.5 block text-sm'>
            {key === 'min' ? 'From' : 'Up to'}
          </label>
          <Select
            id={`${id}${key}`}
            value={search[key] ?? ''}
            onChange={(e) =>
              onChange({ [key]: Number(e.target.value) || undefined })
            }
          >
            <option value=''>{key === 'min' ? 'Any price' : 'No limit'}</option>
            {steps(search, search[key]).map((n) => (
              <option key={n} value={n}>
                {formatMoney(n)}
              </option>
            ))}
          </Select>
        </div>
      ))}
    </div>
  );
}

export const BedsField = ({ search, onChange }: FieldProps) => (
  <Choice
    label='Bedrooms, at least'
    value={search.beds ?? 0}
    onChange={(beds) => onChange({ beds: beds || undefined })}
    options={[
      { value: 0, label: 'Any' },
      ...[1, 2, 3, 4].map((n) => ({ value: n, label: `${n}+` }))
    ]}
  />
);

export function SizeField({ search, onChange }: FieldProps) {
  const id = useId();
  const sizes = [
    ...new Set([...SIZES, ...(search.size ? [search.size] : [])])
  ].sort((a, b) => a - b);
  return (
    <div>
      <label htmlFor={id} className='mb-1.5 block text-sm'>
        Floor area, at least
      </label>
      <Select
        id={id}
        value={search.size ?? ''}
        onChange={(e) =>
          onChange({ size: Number(e.target.value) || undefined })
        }
      >
        <option value=''>Any size</option>
        {sizes.map((n) => (
          <option key={n} value={n}>
            {toDisplayArea(n)} {areaUnit}
          </option>
        ))}
      </Select>
    </div>
  );
}

function Checks({
  legend,
  options,
  picked,
  onChange,
  className
}: {
  legend: ReactNode;
  options: { value: string; label: string }[];
  picked: string[];
  onChange: (next: string | undefined) => void;
  className?: string;
}) {
  return (
    <fieldset>
      <legend className='mb-2 text-sm font-medium'>{legend}</legend>
      <div className={cn('grid grid-cols-2 gap-x-4', className)}>
        {options.map((o) => (
          <label
            key={o.value}
            className='flex min-h-9 cursor-pointer items-center gap-2.5 text-sm'
          >
            <Checkbox
              checked={picked.includes(o.value)}
              onChange={(e) =>
                onChange(
                  (e.target.checked
                    ? [...picked, o.value]
                    : picked.filter((p) => p !== o.value)
                  )
                    .sort()
                    .join(',') || undefined
                )
              }
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export const TypeField = ({ search, onChange }: FieldProps) => (
  <Checks
    legend='Type'
    options={HOME_TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] }))}
    picked={searchTypes(search)}
    onChange={(type) => onChange({ type })}
  />
);
export const FeatureField = ({ search, onChange }: FieldProps) => (
  <Checks
    legend='Must have'
    options={FEATURE_KEYS.map((f) => ({ value: f, label: FEATURES[f] }))}
    picked={searchFeatures(search)}
    onChange={(features) => onChange({ features })}
  />
);
export const AreaField = ({
  search,
  onChange,
  places,
  className
}: FieldProps & {
  places: Pick<Neighborhood, 'slug' | 'name'>[];
  className?: string;
}) => (
  <Checks
    legend='Neighborhood'
    className={className}
    options={places.map((p) => ({ value: p.slug, label: p.name }))}
    picked={split(search.area)}
    onChange={(area) => onChange({ area })}
  />
);
