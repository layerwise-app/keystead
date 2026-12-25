import { createMiddleware, createServerFn } from '@tanstack/react-start';
import {
  getRequest,
  getRequestHeaders,
  setResponseHeader,
  setResponseStatus
} from '@tanstack/react-start/server';
import { getOwner, isSameSite } from '~/server/access';
import { listNeighborhoods } from '~/server/homes';
import * as owner from '~/server/owner';
import { answerViewing } from '~/server/viewings';
import { asRecord } from './forms';
import { visitor } from './request';

const refuse = () => {
  setResponseStatus(401);
  return new Error('Unauthorized');
};

/** On every function below: a page guard alone would leave them open. */
export const ownerMiddleware = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const request = getRequest();
    if (request.method !== 'GET' && !isSameSite(request))
      throw refuse();
    const user = await getOwner(getRequestHeaders());
    if (!user) throw refuse();
    setResponseHeader('cache-control', 'private, no-store');
    return next({ context: { user } });
  }
);

/** Who is signed in, if it is the owner. */
export const getOwnerSession = createServerFn({ method: 'GET' }).handler(() =>
  getOwner(getRequestHeaders())
);

export type Outcome<T = object> =
  | { ok: true; value: T }
  | { ok: false; error: string };
/** Turns a mistake the agent can fix into a message instead of a crash. */
async function outcome<T>(work: Promise<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await work };
  } catch (error) {
    if (error instanceof owner.UserError)
      return { ok: false, error: error.message };
    throw error;
  }
}

const id = (value: unknown) => {
  if (typeof value !== 'string' || !value || value.length > 80)
    throw new Error('Bad request');
  return value;
};

export const fetchListings = createServerFn({ method: 'GET' })
  .middleware([ownerMiddleware])
  .handler(() => owner.listListings());

export const fetchEditor = createServerFn({ method: 'GET' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => outcome(owner.getEditor(data)));

export const fetchPreview = createServerFn({ method: 'GET' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => outcome(owner.previewListing(data)));

export const createHome = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .handler(() => owner.createListing());

export const saveHome = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { id: string; input: unknown }) => ({
    id: id(raw.id),
    input: raw.input
  }))
  .handler(({ data }) => outcome(owner.saveListing(data.id, data.input)));

export const discardHome = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => outcome(owner.discardChanges(data)));

export const changeStatus = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { id: string; status: string }) => ({
    id: id(raw.id),
    status: raw.status
  }))
  .handler(({ data }) => outcome(owner.setStatus(data.id, data.status)));

export const removeHome = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => outcome(owner.deleteListing(data)));

export const addPreviewLink = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) =>
    outcome(owner.createPreviewLink(data, visitor().origin))
  );

export const endPreviewLink = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => owner.revokePreviewLink(data));

export const beginPicture = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(asRecord)
  .handler(({ data }) => outcome(owner.startPicture(data)));

export const endPicture = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => outcome(owner.finishPicture(data)));

export const removePicture = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => owner.deletePicture(data));

export const beginShareImage = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { id: string; size: number }) => ({
    id: id(raw.id),
    size: Number(raw.size)
  }))
  .handler(({ data }) => outcome(owner.startShareImage(data.id, data.size)));

export const endShareImage = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { id: string; uploadId: string; signature: string }) => ({
    id: id(raw.id),
    uploadId: String(raw.uploadId),
    signature: String(raw.signature).slice(0, 400)
  }))
  .handler(({ data }) =>
    outcome(owner.finishShareImage(data.id, data.uploadId, data.signature))
  );

export const fetchPeople = createServerFn({ method: 'GET' })
  .middleware([ownerMiddleware])
  .handler(() => owner.listPeople());

export const changePerson = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { id: string; values: Record<string, unknown> }) => ({
    id: id(raw.id),
    values: asRecord(raw.values)
  }))
  .handler(({ data }) => owner.updatePerson(data.id, data.values));

export const createNote = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { id: string; body: string }) => ({
    id: id(raw.id),
    body: raw.body
  }))
  .handler(({ data }) => outcome(owner.addNote(data.id, data.body)));

export const removeNote = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => owner.deleteNote(data));

export const removePerson = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((email: string) => String(email).slice(0, 254))
  .handler(({ data }) => owner.deletePerson(data));

export const replyToViewing = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((value: Record<string, string | undefined>) => {
    const raw = asRecord(value);
    const { action } = raw;
    if (action !== 'confirm' && action !== 'move' && action !== 'decline')
      throw new Error('Bad request');
    return {
      id: id(raw.id),
      action: action as 'confirm' | 'move' | 'decline',
      startsAt: typeof raw.startsAt === 'string' ? raw.startsAt : undefined,
      reply: typeof raw.reply === 'string' ? raw.reply : undefined
    };
  })
  .handler(({ data }) => answerViewing(data, visitor().origin));

export const fetchHours = createServerFn({ method: 'GET' })
  .middleware([ownerMiddleware])
  .handler(() => owner.getHours());

export const saveWeek = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { listingId: string | null; rows: unknown }) => ({
    listingId: raw.listingId === null ? null : id(raw.listingId),
    rows: raw.rows
  }))
  .handler(({ data }) => outcome(owner.saveHours(data.listingId, data.rows)));

export const createDayOff = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(asRecord)
  .handler(({ data }) => outcome(owner.addDayOff(data)));

export const deleteDayOff = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator(id)
  .handler(({ data }) => owner.removeDayOff(data));

export const fetchGuides = createServerFn({ method: 'GET' })
  .middleware([ownerMiddleware])
  .handler(() => listNeighborhoods());

export const saveGuide = createServerFn({ method: 'POST' })
  .middleware([ownerMiddleware])
  .validator((raw: { id: string; values: unknown }) => ({
    id: id(raw.id),
    values: raw.values
  }))
  .handler(({ data }) => outcome(owner.saveGuide(data.id, data.values)));
