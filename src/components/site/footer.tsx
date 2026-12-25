import { Link } from '@tanstack/react-router';
import { config } from '~/config';

const phoneHref = `tel:${config.agent.phone.replace(/\s/g, '')}`;

export function Footer() {
  const { agent } = config;
  return (
    <footer className='no-print mt-24 border-t border-ink md:mt-36'>
      <div className='sheet grid gap-y-10 py-12 md:grid-cols-12 md:gap-x-8 md:py-16'>
        <div className='md:col-span-6'>
          <p className='title-2'>
            Call me on{' '}
            <a href={phoneHref} className='link whitespace-nowrap'>
              {agent.phone}
            </a>
          </p>
          <p className='mt-3 text-sm text-soft'>{agent.officeHours}</p>
        </div>
        <address className='text-sm not-italic md:col-span-3'>
          {agent.name}
          <br />
          {agent.office.street}
          <br />
          {agent.office.postcode} {agent.office.city}
          <br />
          <a href={`mailto:${agent.email}`} className='link'>
            {agent.email}
          </a>
        </address>
        <ul className='grid grid-cols-2 gap-x-6 gap-y-1.5 self-start text-sm md:col-span-3'>
          {(
            [
              ['/homes', 'Homes'],
              ['/neighborhoods', 'Neighborhoods'],
              ['/selling', 'Selling'],
              ['/about', 'About'],
              ['/contact', 'Contact'],
              ['/saved', 'Saved homes']
            ] as const
          ).map(([to, label]) => (
            <li key={to}>
              <Link to={to} className='link decoration-transparent'>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className='sheet flex flex-wrap items-center justify-between gap-x-8 gap-y-5 border-t border-line py-6 text-xs text-soft'>
        <p>
          {/* oxlint-disable-next-line react/purity -- a year, on the server */}
          © {new Date().getUTCFullYear()} {config.brand.name}. License{' '}
          {agent.license}.
        </p>
        <Link to='/sign-in' className='link'>
          Agent sign-in
        </Link>
        <a
          href='https://layerwise.app'
          target='_blank'
          rel='noopener'
          className='sm:ml-auto'
        >
          <img
            src='https://layerwise.app/powered-by.png'
            alt='Powered by Layerwise'
            width={174}
            height={28}
            loading='lazy'
          />
        </a>
      </div>
    </footer>
  );
}
