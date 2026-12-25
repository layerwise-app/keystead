import { notFound } from '@tanstack/react-router';
import { createMiddleware, createServerFn } from '@tanstack/react-start';
import * as demo from '~/server/demo';
import { today } from './time';

const demoMiddleware = createMiddleware({ type: 'function' }).server(
  ({ next }) => {
    if (!demo.demoEnabled()) throw notFound();
    return next();
  }
);

export const demoListings = createServerFn({ method: 'GET' })
  .middleware([demoMiddleware])
  .handler(() => ({ rows: demo.demoListings(), now: Date.now() }));

export const demoEditor = createServerFn({ method: 'GET' })
  .middleware([demoMiddleware])
  .validator((id: string) => String(id).slice(0, 80))
  .handler(({ data }) => demo.demoEditor(data));

export const demoPeople = createServerFn({ method: 'GET' })
  .middleware([demoMiddleware])
  .handler(() => demo.demoPeopleRows());

export const demoViewings = createServerFn({ method: 'GET' })
  .middleware([demoMiddleware])
  .handler(() => ({
    ...demo.demoHours(),
    people: demo.demoPeopleRows(),
    today: today()
  }));

export const demoGuides = createServerFn({ method: 'GET' })
  .middleware([demoMiddleware])
  .handler(() => demo.demoGuides());
