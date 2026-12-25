import { config } from '~/config';
import { beginPicture, endPicture } from './owner.functions';
import { uploadToStorage } from './storage';
import type { Picture } from './types';

const WIDTHS = [480, 960, 1600];

export const toBlob = (
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No picture'))),
      type,
      quality
    )
  );

async function resize(bitmap: ImageBitmap, width: number): Promise<Blob> {
  const height = Math.round((bitmap.height / bitmap.width) * width);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  // Safari has no WebP encoder and quietly answers with a PNG instead.
  const webp = await toBlob(canvas, 'image/webp', 0.78);
  return webp.type === 'image/webp'
    ? webp
    : toBlob(canvas, 'image/jpeg', 0.82);
}

/**
 * Resizes a photo here in the browser and sends each size straight to
 * Storage. The original, with its location data, never leaves the device.
 */
export async function uploadPicture(
  listingId: string,
  file: File
): Promise<Picture> {
  if (file.size > config.limits.pictureBytes)
    throw new Error(`${file.name} is over 15 MB.`);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`${file.name} isn’t a photo this browser can read.`);
  }
  const own = Math.min(bitmap.width, WIDTHS.at(-1)!);
  const widths = [...new Set([...WIDTHS.filter((w) => w < own), own])];
  const blobs = await Promise.all(widths.map((w) => resize(bitmap, w)));
  const height = Math.round((bitmap.height / bitmap.width) * own);
  bitmap.close();
  const started = await beginPicture({
    data: {
      listingId,
      originalSize: file.size,
      contentType: blobs[0]!.type,
      w: own,
      h: height,
      files: widths.map((width, i) => ({ width, size: blobs[i]!.size }))
    }
  });
  if (!started.ok) throw new Error(started.error);
  await Promise.all(
    started.value.uploads.map((upload) =>
      uploadToStorage(
        { url: upload.url, headers: upload.headers },
        blobs[widths.indexOf(upload.width)]!
      )
    )
  );
  const done = await endPicture({ data: started.value.pictureId });
  if (!done.ok) throw new Error(done.error);
  return done.value;
}
