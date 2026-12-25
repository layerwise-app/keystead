import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { config } from '~/config';
import { removePicture } from '~/lib/owner.functions';
import { pictureUrl } from '~/lib/pictures';
import type { Picture, PictureRef } from '~/lib/types';
import { uploadPicture } from '~/lib/upload';
import { cn } from '~/lib/utils';
import { ArrowLeft, ArrowRight, Cross } from '~/components/site/icons';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { useDemo } from './shell';

const { picturesPerHome } = config.limits;

/**
 * Pictures in the order visitors see them. Drag to reorder, or use the arrow
 * buttons. The first is the cover.
 */
export function PicturesSection({
  listingId,
  pictures,
  library,
  onLibrary,
  onChange
}: {
  listingId: string;
  pictures: PictureRef[];
  library: Picture[];
  onLibrary: (update: (old: Picture[]) => Picture[]) => void;
  onChange: (update: (old: PictureRef[]) => PictureRef[]) => void;
}) {
  const demo = useDemo();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<{ done: number; of: number } | null>(null);
  const [over, setOver] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);

  const upload = async (files: File[]) => {
    if (demo) {
      toast('This is a read-only demo. Nothing is saved here.');
      return;
    }
    const room = picturesPerHome - library.length;
    if (files.length > room)
      toast(
        room > 0
          ? `Only ${room} more fit: a home can have ${picturesPerHome}.`
          : `A home can have ${picturesPerHome} pictures. Remove one first.`
      );
    const batch = files.slice(0, Math.max(0, room));
    if (!batch.length) return;
    setBusy({ done: 0, of: batch.length });
    // One at a time keeps their order, and a phone's memory in check.
    for (const [i, file] of batch.entries()) {
      try {
        const picture = await uploadPicture(listingId, file);
        onLibrary((old) => [...old, picture]);
        onChange((old) => [...old, { id: picture.id, alt: '' }]);
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        toast(
          message.includes('StorageQuotaExceeded')
            ? 'Storage is full. Delete some files and try again.'
            : message || `${file.name} was not uploaded.`
        );
      }
      setBusy({ done: i + 1, of: batch.length });
    }
    setBusy(null);
  };

  const move = (id: string, to: number) =>
    onChange((old) => {
      const from = old.findIndex((p) => p.id === id);
      if (from < 0 || to < 0 || to >= old.length || from === to) return old;
      const next = [...old];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  const remove = async (id: string) => {
    onChange((old) => old.filter((p) => p.id !== id));
    const { deleted } = await removePicture({ data: id }).catch(() => ({
      deleted: false
    }));
    if (deleted) onLibrary((old) => old.filter((p) => p.id !== id));
  };

  const unused = library.filter((p) => !pictures.some((x) => x.id === p.id));
  return (
    <div
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setOver(false);
        void upload([...e.dataTransfer.files]);
      }}
    >
      <ol className='grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 xl:grid-cols-4'>
        {pictures.map((ref, i) => {
          const picture = library.find((p) => p.id === ref.id);
          if (!picture) return null;
          return (
            <li
              key={ref.id}
              draggable={!demo}
              onDragStart={(e) => {
                setDragging(ref.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', ref.id);
              }}
              onDragEnter={() => dragging && move(dragging, i)}
              onDragOver={(e) => dragging && e.preventDefault()}
              onDrop={(e) => dragging && e.preventDefault()}
              onDragEnd={() => setDragging(null)}
              className={cn(
                'group transition-opacity',
                dragging === ref.id && 'opacity-35'
              )}
            >
              <div className='relative cursor-grab active:cursor-grabbing'>
                <img
                  src={pictureUrl(picture, picture.sizes[0] ?? 480)}
                  width={picture.w}
                  height={picture.h}
                  alt=''
                  draggable={false}
                  className='aspect-3/2 w-full bg-water object-cover'
                />
                {i === 0 ? (
                  <span className='absolute top-0 left-0 bg-ink px-1.5 py-0.5 text-xs text-chalk'>
                    Cover
                  </span>
                ) : null}
                {demo ? null : (
                  <div className='absolute right-0 bottom-0 flex bg-paper'>
                    <IconButton
                      label={`Move picture ${i + 1} earlier`}
                      disabled={i === 0}
                      onClick={() => move(ref.id, i - 1)}
                    >
                      <ArrowLeft className='size-4' />
                    </IconButton>
                    <IconButton
                      label={`Move picture ${i + 1} later`}
                      disabled={i === pictures.length - 1}
                      onClick={() => move(ref.id, i + 1)}
                    >
                      <ArrowRight className='size-4' />
                    </IconButton>
                    <IconButton
                      label={`Remove picture ${i + 1}`}
                      onClick={() => void remove(ref.id)}
                    >
                      <Cross className='size-4' />
                    </IconButton>
                  </div>
                )}
              </div>
              <Input
                aria-label={`What picture ${i + 1} shows`}
                placeholder='What does it show?'
                value={ref.alt}
                maxLength={240}
                className='mt-1.5 h-8 px-2'
                onChange={(e) => {
                  const alt = e.target.value;
                  onChange((old) =>
                    old.map((p) => (p.id === ref.id ? { ...p, alt } : p))
                  );
                }}
              />
            </li>
          );
        })}
        <li>
          <button
            type='button'
            disabled={busy !== null}
            onClick={() => input.current?.click()}
            className={cn(
              'grid aspect-3/2 w-full place-items-center border border-dashed border-input p-3 text-center transition-colors hover:border-ink hover:bg-paper',
              over && 'border-moss bg-moss-wash'
            )}
          >
            <span role='status'>
              {busy
                ? `Uploading ${Math.min(busy.done + 1, busy.of)} of ${busy.of}…`
                : 'Add photos'}
              <span className='block text-xs text-soft'>
                {busy
                  ? 'You can keep working'
                  : `${pictures.length} of ${picturesPerHome}, up to 15 MB each`}
              </span>
            </span>
          </button>
          <input
            ref={input}
            type='file'
            accept='image/jpeg,image/png,image/webp,image/avif,image/heic'
            multiple
            hidden
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = '';
              void upload(files);
            }}
          />
        </li>
      </ol>
      {unused.length ? (
        <div className='mt-5 flex flex-wrap items-center gap-2 text-xs text-soft'>
          <span>Not shown in this version:</span>
          {unused.map((p) => (
            <Button
              key={p.id}
              variant='quiet'
              size='xs'
              className='h-auto p-1'
              aria-label='Put this picture back'
              onClick={() => onChange((old) => [...old, { id: p.id, alt: '' }])}
            >
              <img
                src={pictureUrl(p, p.sizes[0] ?? 480)}
                alt=''
                className='h-8 w-12 object-cover'
              />
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const IconButton = ({
  label,
  ...props
}: { label: string } & React.ComponentProps<'button'>) => (
  <button
    type='button'
    aria-label={label}
    title={label}
    className='grid size-7 place-items-center hover:bg-moss-wash disabled:opacity-30'
    {...props}
  />
);
