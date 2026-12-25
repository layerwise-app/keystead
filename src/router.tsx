import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';
import { DefaultCatchBoundary } from './components/DefaultCatchBoundary';
import { NotFound } from './components/NotFound';
import { routeTree } from './routeTree.gen';

const isHome = (path = '') => /^\/homes\/[^/]+$/.test(path);

export function getRouter() {
  const queryClient = new QueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    // A preloaded home is ready when its card is clicked, so the picture can
    // start moving at once.
    defaultPreloadStaleTime: 30_000,
    scrollRestoration: true,
    defaultErrorComponent: DefaultCatchBoundary,
    defaultNotFoundComponent: () => <NotFound />,
    // Only opening a home and coming back are animated. Filtering is not.
    defaultViewTransition: {
      types: ({ fromLocation, toLocation, pathChanged }) =>
        pathChanged &&
        fromLocation &&
        isHome(fromLocation.pathname) !== isHome(toLocation.pathname)
          ? [isHome(toLocation.pathname) ? 'open-home' : 'close-home']
          : false
    }
  });
  setupRouterSsrQueryIntegration({ router, queryClient });
  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
