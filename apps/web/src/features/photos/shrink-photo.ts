import { fitWithin, MAX_SIDE, stripJpegMetadata } from '@oo27/core/photos';
import { maxFileBytes } from '@oo27/core/storage';

const QUALITIES = [0.8, 0.7, 0.6];

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

async function toFile(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  const webp = await encode(canvas, 'image/webp', quality);
  if (webp?.type === 'image/webp') return webp;
  // Safari can't write WebP, and quietly makes a PNG.
  const jpeg = await encode(canvas, 'image/jpeg', quality);
  if (!jpeg) return null;
  const bytes = new Uint8Array(await jpeg.arrayBuffer());
  return new Blob([stripJpegMetadata(bytes)], { type: 'image/jpeg' });
}

/**
 * Redraws the photo at a size we can afford to store. That also drops the camera's hidden details,
 * such as where it was taken. The error messages are shown to the person as they are.
 */
export async function shrinkPhoto(file: Blob, limit: number = maxFileBytes.couple): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => {
    throw new Error('This browser can’t open that photo. Save it as a JPEG and try again.');
  });
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    for (let side = MAX_SIDE; context && side >= 640; side = Math.round(side * 0.8)) {
      const size = fitWithin(bitmap.width, bitmap.height, side);
      canvas.width = size.width;
      canvas.height = size.height;
      // A see-through picture would turn black as a JPEG.
      context.fillStyle = '#fff';
      context.fillRect(0, 0, size.width, size.height);
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, size.width, size.height);
      for (const quality of QUALITIES) {
        const result = await toFile(canvas, quality);
        if (result && result.size <= limit) return result;
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error('That photo is too big to shrink. Try another one.');
}
