import type { ReactNode } from 'react';
import { Footer } from './footer';
import { Header } from './header';

export function Page({
  children,
  footer = true
}: {
  children: ReactNode;
  footer?: boolean;
}) {
  return (
    <>
      <a
        href='#content'
        className='sr-only z-50 bg-ink px-4 py-2 text-chalk focus:not-sr-only focus:fixed focus:top-3 focus:left-3'
      >
        Skip to the content
      </a>
      <Header />
      <main id='content'>{children}</main>
      {footer ? <Footer /> : null}
    </>
  );
}
