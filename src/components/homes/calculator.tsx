import { useId, useState } from 'react';
import { config } from '~/config';
import { formatMoney } from '~/lib/format';
import type { Cost, PublicHome } from '~/lib/types';
import { Input } from '~/components/ui/input';

export const monthly = (costs: Cost[]) =>
  costs.reduce((sum, c) => sum + (c.per === 'year' ? c.amount / 12 : c.amount), 0);

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

/** Repayment per month on an annuity loan. */
export const repayment = (loan: number, percent: number, years: number) => {
  const rate = percent / 100 / 12;
  const months = years * 12;
  return rate === 0
    ? loan / months
    : (loan * rate) / (1 - (1 + rate) ** -months);
};

/** What living here costs, with every assumption in the open. */
export function Calculator({
  home
}: {
  home: Pick<PublicHome, 'price' | 'deal' | 'costs'>;
}) {
  const defaults = config.calculator;
  const id = useId();
  const [deposit, setDeposit] = useState(String(defaults.depositPercent));
  const [interest, setInterest] = useState(String(defaults.interestPercent));
  const [years, setYears] = useState(String(defaults.termYears));
  const running = monthly(home.costs);

  if (home.deal === 'rent') {
    const months = defaults.rentDepositMonths;
    return (
      <Result
        total={home.price + running}
        rows={[
          ['Rent', home.price],
          ['Running costs', running]
        ]}
        note={`You also pay a deposit of ${months} months’ rent, ${formatMoney(home.price * months)}, returned within 30 days of leaving. Running costs are the last tenant’s average. There is no agent’s fee for tenants.`}
      />
    );
  }

  const d = clamp(Number(deposit), 0, 100);
  const i = clamp(Number(interest), 0, 20);
  const y = clamp(Number(years), 1, 50);
  const loan = home.price * (1 - d / 100);
  const pay = loan > 0 ? repayment(loan, i, y) : 0;
  const upfront =
    home.price * (d / 100) +
    (home.price * defaults.purchaseCostsPercent) / 100;
  return (
    <div>
      <div className='mb-6 grid grid-cols-3 gap-3'>
        {(
          [
            ['Deposit, %', deposit, setDeposit],
            ['Interest, %', interest, setInterest],
            ['Years', years, setYears]
          ] as const
        ).map(([label, value, set]) => (
          <div key={label}>
            <label htmlFor={`${id}${label}`} className='mb-1.5 block text-sm'>
              {label}
            </label>
            <Input
              id={`${id}${label}`}
              inputMode='decimal'
              value={value}
              onChange={(e) => set(e.target.value.replace(',', '.'))}
              className='figures'
            />
          </div>
        ))}
      </div>
      <Result
        total={pay + running}
        rows={[
          [`Loan of ${formatMoney(loan)}`, pay],
          ['Running costs', running]
        ]}
        note={`You need about ${formatMoney(upfront)} at the start: the deposit, and ${defaults.purchaseCostsPercent}% of the price for transfer tax, notary and registration. This assumes a repayment loan with the same rate for all ${y} years and leaves out insurance the bank may ask for. It is an estimate, not an offer.`}
      />
    </div>
  );
}

function Result({
  total,
  rows,
  note
}: {
  total: number;
  rows: [string, number][];
  note: string;
}) {
  return (
    <div aria-live='polite'>
      <dl className='figures border-t border-ink'>
        {rows.map(([label, value]) => (
          <div
            key={label}
            className='flex justify-between gap-4 border-b border-line py-2.5'
          >
            <dt>{label}</dt>
            <dd>{formatMoney(Math.round(value))}</dd>
          </div>
        ))}
        <div className='flex items-baseline justify-between gap-4 py-3'>
          <dt className='font-medium'>Each month</dt>
          <dd className='title-2 figures'>{formatMoney(Math.round(total))}</dd>
        </div>
      </dl>
      <p className='text-sm text-soft'>{note}</p>
    </div>
  );
}
