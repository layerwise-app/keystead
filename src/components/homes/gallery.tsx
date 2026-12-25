import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent
} from 'react';
import { pictureUrl } from '~/lib/pictures';
import type { Picture } from '~/lib/types';
import { cn } from '~/lib/utils';
import { ArrowLeft, ArrowRight, Cross } from '~/components/site/icons';
import { Photo } from '~/components/site/photo';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle
} from '~/components/ui/dialog';

/**
 * One large picture, moved by swipe, arrow keys, buttons or the strip below.
 * The first is the picture that arrives from the list.
 */
export function Gallery({ pictures }: { pictures: Picture[] }) {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const go = useCallback(
    (to: number) =>
      setIndex(((to % pictures.length) + pictures.length) % pictures.length),
    [pictures.length]
  );
  if (!pictures.length) return <div className='h-[50vh] bg-water' />;
  const picture = pictures[index]!;

  return (
    <section
      aria-roledescription='carousel'
      aria-label='Pictures'
      onKeyDown={(event) => {
        if (event.key === 'ArrowRight') go(index + 1);
        else if (event.key === 'ArrowLeft') go(index - 1);
        else return;
        event.preventDefault();
      }}
    >
      <Track
        pictures={pictures}
        index={index}
        go={go}
        onOpen={() => setFull(true)}
        className='h-[min(72vw,68dvh)] lg:h-[min(56vw,72dvh)]'
        sizes='100vw'
        travelling
      />
      <div className='sheet flex items-center gap-4 pt-3 text-sm'>
        <p aria-live='polite' className='min-w-0 flex-1 truncate'>
          {picture.caption || picture.alt}
        </p>
        <p className='figures text-soft'>
          {index + 1} of {pictures.length}
        </p>
        <div className='-mr-2.5 flex'>
          <button
            type='button'
            aria-label='Previous picture'
            className='grid size-11 place-items-center hover:text-brick'
            onClick={() => go(index - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            type='button'
            aria-label='Next picture'
            className='grid size-11 place-items-center hover:text-brick'
            onClick={() => go(index + 1)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
      <Dialog open={full} onOpenChange={setFull}>
        <DialogContent
          aria-describedby={undefined}
          showCloseButton={false}
          className='flex h-dvh max-h-none w-screen max-w-none flex-col gap-0 border-0 bg-chalk p-0 sm:max-w-none'
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') go(index + 1);
            else if (event.key === 'ArrowLeft') go(index - 1);
          }}
        >
          <DialogTitle className='sr-only'>Pictures</DialogTitle>
          <Track
            pictures={pictures}
            index={index}
            go={go}
            contain
            className='min-h-0 flex-1'
            sizes='100vw'
          />
          <div className='flex items-center gap-4 px-5 py-2 text-sm'>
            <p className='min-w-0 flex-1'>{picture.caption || picture.alt}</p>
            <p className='figures text-soft'>
              {index + 1} of {pictures.length}
            </p>
            <button
              type='button'
              aria-label='Previous picture'
              className='grid size-11 place-items-center'
              onClick={() => go(index - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              type='button'
              aria-label='Next picture'
              className='grid size-11 place-items-center'
              onClick={() => go(index + 1)}
            >
              <ArrowRight />
            </button>
            <DialogClose
              aria-label='Close'
              className='grid size-11 place-items-center'
            >
              <Cross />
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Track({
  pictures,
  index,
  go,
  onOpen,
  contain = false,
  travelling = false,
  className,
  sizes
}: {
  pictures: Picture[];
  index: number;
  go: (to: number) => void;
  onOpen?: () => void;
  contain?: boolean;
  travelling?: boolean;
  className?: string;
  sizes: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; at: number } | null>(null);
  const [drag, setDrag] = useState(0);
  const dragged = useRef(false);
  // Neighbors load once the first picture is on screen.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 500);
    return () => clearTimeout(timer);
  }, []);

  const end = (event: PointerEvent) => {
    const from = start.current;
    if (!from) return;
    start.current = null;
    const width = box.current!.clientWidth;
    const dx = event.clientX - from.x;
    const fast = Math.abs(dx) / Math.max(1, event.timeStamp - from.at) > 0.45;
    if (dragged.current && (Math.abs(dx) > width * 0.22 || fast)) {
      const to = index + (dx < 0 ? 1 : -1);
      if (to >= 0 && to < pictures.length) go(to);
    }
    setDrag(0);
  };

  return (
    <div
      ref={box}
      className={cn('relative touch-pan-y overflow-hidden', className)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        start.current = {
          x: event.clientX,
          y: event.clientY,
          at: event.timeStamp
        };
        dragged.current = false;
      }}
      onPointerMove={(event) => {
        const from = start.current;
        if (!from) return;
        const dx = event.clientX - from.x;
        if (!dragged.current && Math.abs(dx) < 8) return;
        if (!dragged.current) {
          dragged.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        // The ends resist, so it is clear there is nothing further.
        const edge =
          (index === 0 && dx > 0) ||
          (index === pictures.length - 1 && dx < 0);
        setDrag(edge ? dx / 4 : dx);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div
        className={cn(
          'flex h-full',
          drag === 0 && 'transition-transform duration-350 ease-survey'
        )}
        style={{
          transform: `translate3d(calc(${-index * 100}% + ${drag}px),0,0)`
        }}
      >
        {pictures.map((picture, i) => {
          const near = Math.abs(i - index) <= (ready ? 1 : 0);
          const image = (
            <Photo
              picture={picture}
              sizes={sizes}
              priority={near}
              // The card's own picture shows until the large one has loaded.
              style={
                i === 0 && !contain
                  ? {
                      backgroundImage: `url("${pictureUrl(picture, picture.sizes.find((w) => w >= 900) ?? picture.sizes[0]!)}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center'
                    }
                  : undefined
              }
              className={cn(
                'size-full',
                contain && 'bg-chalk object-contain',
                travelling && i === 0 && index === 0 && 'home-picture'
              )}
            />
          );
          return (
            <div
              key={picture.id}
              className='h-full w-full shrink-0'
              aria-hidden={i !== index}
              inert={i !== index}
            >
              {onOpen ? (
                <button
                  type='button'
                  aria-label={`${picture.alt}. Open full screen`}
                  className='block size-full cursor-zoom-in focus-visible:-outline-offset-4'
                  onClick={() => {
                    if (!dragged.current) onOpen();
                  }}
                >
                  {image}
                </button>
              ) : (
                image
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
