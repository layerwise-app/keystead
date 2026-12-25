/// <reference types="vite/client" />
import type { QueryClient } from '@tanstack/react-query';
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState
} from '@tanstack/react-router';
import type { ReactNode } from 'react';
import textFont from '@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2?url';
import displayFont from '@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2?url';
import { DefaultCatchBoundary } from '~/components/DefaultCatchBoundary';
import { NotFound } from '~/components/NotFound';
import { Toaster } from '~/components/ui/sonner';
import { config } from '~/config';
import { site } from '~/lib/site';
import { themeCss } from '~/lib/theme';
import { seo } from '~/utils/seo';
import '~/styles/app.css';

const font = (href: string) => ({
  rel: 'preload',
  as: 'font',
  type: 'font/woff2',
  href,
  crossOrigin: 'anonymous' as const
});

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  // Site-wide defaults; each page's `seo()` overrides tags with the same name.
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: config.theme.colors.chalk },
      ...(site.googleSiteVerification
        ? [
            {
              name: 'google-site-verification',
              content: site.googleSiteVerification
            }
          ]
        : []),
      ...seo({ title: site.name, description: site.description }).meta
    ],
    links: [
      font(textFont),
      font(displayFont),
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/logo.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' }
    ],
    styles: [{ children: themeCss }]
  }),
  errorComponent: (props) => (
    <Document>
      <DefaultCatchBoundary {...props} />
    </Document>
  ),
  notFoundComponent: () => <NotFound />,
  component: () => (
    <Document>
      <Outlet />
    </Document>
  )
});

function Document({ children }: { children: ReactNode }) {
  return (
    <html lang='en'>
      <head>
        <HeadContent />
      </head>
      <body>
        <Waiting />
        {children}
        <Toaster />
        <Scripts />
      </body>
    </html>
  );
}

/** A line along the top while another page takes longer than a moment. */
function Waiting() {
  const waiting = useRouterState({
    select: (s) =>
      s.isLoading &&
      s.resolvedLocation !== undefined &&
      s.resolvedLocation.pathname !== s.location.pathname
  });
  return waiting ? (
    <div role='status' className='waiting'>
      <span className='sr-only'>Loading</span>
    </div>
  ) : null;
}
