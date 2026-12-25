import { useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { useEffect } from 'react';
import { config } from '~/config';
import { Button } from './ui/button';

export function DefaultCatchBoundary({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => console.error(error), [error]);
  return (
    <div className='sheet py-20 md:py-28' role='alert'>
      <h1 className='title-1 max-w-2xl'>This page didn’t load</h1>
      <p className='mt-5 max-w-md text-soft'>
        Something went wrong on my side. Try again, or call me on{' '}
        <a
          className='link whitespace-nowrap text-ink'
          href={`tel:${config.agent.phone.replace(/\s/g, '')}`}
        >
          {config.agent.phone}
        </a>
        .
      </p>
      <div className='mt-8 flex gap-3'>
        <Button
          onClick={() => {
            reset();
            void router.invalidate();
          }}
        >
          Try again
        </Button>
        <Button asChild variant='outline'>
          <a href='/'>Go to the front page</a>
        </Button>
      </div>
    </div>
  );
}
