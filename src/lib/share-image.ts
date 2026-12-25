import { config } from '~/config';
import { formatBeds, formatArea, formatPrice, STATUS_LABEL } from './format';
import { beginShareImage, endShareImage, fetchEditor } from './owner.functions';
import { largest, pictureUrl } from './pictures';
import { shareSignature } from './share';
import { uploadToStorage } from './storage';
import type { HomeInput, Picture, Status } from './types';
import { toBlob } from './upload';

type Shared = Pick<
  HomeInput,
  'title' | 'price' | 'deal' | 'bedrooms' | 'area'
> & { status: Status; place: string };

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The picture did not load.'));
    image.src = src;
  });

/** Draws the 1200 × 630 image that link previews show: picture and price. */
export async function drawShareImage(
  home: Shared,
  cover: Picture
): Promise<HTMLCanvasElement> {
  const { colors, fonts } = config.theme;
  const [image] = await Promise.all([
    load(pictureUrl(cover, largest(cover))),
    document.fonts.load(`400 60px ${fonts.display}`),
    document.fonts.load(`500 28px ${fonts.text}`)
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const c = canvas.getContext('2d')!;
  const strip = 168;
  const w = 1200;
  const h = 630 - strip;
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const iw = image.naturalWidth * scale;
  const ih = image.naturalHeight * scale;
  c.imageSmoothingQuality = 'high';
  c.fillStyle = colors.chalk;
  c.fillRect(0, 0, 1200, 630);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  c.drawImage(image, (w - iw) / 2, (h - ih) * 0.45, iw, ih);
  c.restore();
  c.fillStyle = colors.ink;
  c.fillRect(0, h, 1200, 2);

  const price = formatPrice(home.price ?? 0, home.deal);
  c.textBaseline = 'alphabetic';
  c.textAlign = 'right';
  c.font = `400 58px ${fonts.display}`;
  c.fillText(price, 1152, h + 84);
  const priceWidth = c.measureText(price).width;
  c.font = `500 26px ${fonts.text}`;
  c.fillStyle =
    home.status === 'for_sale' || home.status === 'for_rent'
      ? colors.inkSoft
      : colors.brick;
  c.fillText(STATUS_LABEL[home.status], 1152, h + 130);

  c.textAlign = 'left';
  c.fillStyle = colors.ink;
  let size = 58;
  do {
    c.font = `400 ${size}px ${fonts.display}`;
    size -= 2;
  } while (
    size > 32 &&
    c.measureText(home.title).width > 1200 - 96 - priceWidth - 48
  );
  c.fillText(home.title, 48, h + 84);
  c.font = `400 26px ${fonts.text}`;
  c.fillStyle = colors.inkSoft;
  c.fillText(
    [formatBeds(home.bedrooms ?? 0), formatArea(home.area ?? 0), home.place]
      .filter(Boolean)
      .join(', '),
    48,
    h + 130
  );
  return canvas;
}

/** Draws and stores the share image of a public home, if it is out of date. */
export async function refreshShareImage(id: string) {
  const loaded = await fetchEditor({ data: id });
  if (!loaded.ok) throw new Error(loaded.error);
  const { input, status, library, neighborhoods, shareStale, hasChanges } =
    loaded.value;
  const cover = library.find((p) => p.id === input.pictures[0]?.id);
  if (!shareStale || hasChanges || !cover) return;
  const home = {
    ...input,
    status,
    place: neighborhoods.find((n) => n.id === input.neighborhoodId)?.name ?? ''
  };
  const canvas = await drawShareImage(home, cover);
  const blob = await toBlob(canvas, 'image/jpeg', 0.86);
  const started = await beginShareImage({ data: { id, size: blob.size } });
  if (!started.ok) throw new Error(started.error);
  await uploadToStorage(started.value, blob);
  const done = await endShareImage({
    data: {
      id,
      uploadId: started.value.id,
      signature: shareSignature(home)
    }
  });
  if (!done.ok) throw new Error(done.error);
}
