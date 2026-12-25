import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { config } from '~/config';
import { useLists } from '~/lib/shortlist';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger
} from '~/components/ui/dialog';
import { SaveMark } from './icons';
import { Mark } from './mark';

const NAV = [
  { to: '/homes', label: 'Homes' },
  { to: '/neighborhoods', label: 'Neighborhoods' },
  { to: '/selling', label: 'Selling' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' }
] as const;

export function Header() {
  const { saved, compare } = useLists();
  const [open, setOpen] = useState(false);
  return (
    <header className='no-print sticky top-0 z-40 border-b border-ink bg-chalk'>
      <div className='sheet flex h-16 items-center gap-8'>
        <Link
          to='/'
          className='flex items-center gap-2.5 font-display text-[1.6rem] leading-none tracking-[-0.02em]'
        >
          <Mark className='size-7' />
          {config.brand.name}
        </Link>
        <nav aria-label='Main' className='ml-auto hidden md:block'>
          <ul className='flex gap-7 text-sm'>
            {NAV.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className='block border-b-2 border-transparent py-1 transition-colors hover:border-ink/30'
                  activeProps={{ className: 'border-ink!' }}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className='ml-auto flex items-center gap-5 text-sm md:ml-0 md:border-l md:border-line md:pl-7'>
          {compare.length > 1 ? (
            <Link
              to='/compare'
              search={{ homes: compare.join(',') }}
              className='hidden py-1 text-brick underline decoration-1 underline-offset-4 sm:block'
            >
              Compare {compare.length}
            </Link>
          ) : null}
          <Link
            to='/saved'
            className='flex h-11 items-center gap-1.5'
            aria-label={`Saved homes, ${saved.length}`}
          >
            <SaveMark on={saved.length > 0} className='size-5' />
            <span className='min-w-[1ch] tabular-nums'>{saved.length}</span>
          </Link>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className='h-11 md:hidden'>Menu</DialogTrigger>
            <DialogContent
              aria-describedby={undefined}
              showCloseButton={false}
              className='top-0 left-0 h-dvh max-h-none w-full max-w-none translate-0 content-start gap-0 border-0 bg-chalk p-0 sm:max-w-none'
            >
              <div className='flex h-16 items-center justify-between border-b border-ink px-5'>
                <DialogTitle className='flex items-center gap-2.5 font-display text-[1.6rem] leading-none tracking-[-0.02em]'>
                  <Mark className='size-7' />
                  {config.brand.name}
                </DialogTitle>
                <DialogClose className='h-11 text-sm'>Close</DialogClose>
              </div>
              <ul>
                {NAV.map((item) => (
                  <li key={item.to} className='border-b border-line'>
                    <Link
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className='block px-5 py-4 font-display text-3xl'
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                {compare.length ? (
                  <li className='border-b border-line'>
                    <Link
                      to='/compare'
                      search={{ homes: compare.join(',') }}
                      onClick={() => setOpen(false)}
                      className='block px-5 py-4 font-display text-3xl text-brick'
                    >
                      Compare {compare.length}
                    </Link>
                  </li>
                ) : null}
              </ul>
              <p className='px-5 pt-6 text-base'>
                <a href={`tel:${config.agent.phone.replace(/\s/g, '')}`}>
                  {config.agent.phone}
                </a>
                <br />
                <span className='text-soft'>{config.agent.officeHours}</span>
              </p>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
