import { z } from 'zod';

export const photoPurposes = [
  'hero',
  'story',
  'memories',
  'moments',
  'squad',
  'puzzle',
  'share',
] as const;
export type PhotoPurpose = (typeof photoPurposes)[number];

/** The only sizes ever asked for, which keeps us inside 5,000 free resizes a month. */
export const photoWidths = [480, 960, 1600] as const;
export type PhotoWidth = (typeof photoWidths)[number];
export const MAX_SIDE = 2560;
/** WhatsApp and the others expect this shape for a link's picture. */
export const SHARE_SIZE = { width: 1200, height: 630 };

const keyPattern = new RegExp(
  `^content/(${photoPurposes.join('|')})/[0-9A-HJKMNP-TV-Z]{26}\\.(webp|jpg)$`,
);
export const isPhotoKey = (key: string) => keyPattern.test(key);

/** Stands in for the key until the upload is done, so the form can't be saved without the photo. */
export const UPLOADING = 'uploading';

export const photoSchema = z
  .object({
    key: z
      .string()
      .refine((key) => key !== UPLOADING, 'Wait for the photo to finish')
      .refine(
        (key) => key === '' || key === UPLOADING || isPhotoKey(key),
        'Choose the photo again',
      ),
    alt: z.string().trim().max(200, 'Use 200 characters or fewer'),
  })
  .refine(({ key, alt }) => key === '' || alt !== '', {
    path: ['alt'],
    message: 'Say what the photo shows',
  });
export type Photo = z.output<typeof photoSchema>;

export const noPhoto: Photo = { key: '', alt: '' };

export const toPhoto = (row: { imageKey: string | null; imageAlt: string } | undefined): Photo =>
  row?.imageKey ? { key: row.imageKey, alt: row.imageAlt } : noPhoto;

export const fromPhoto = ({ key, alt }: Photo) => ({
  imageKey: key || null,
  imageAlt: key ? alt : '',
});

export const photoUrl = (key: string, width?: PhotoWidth) =>
  `/media/${key}${width ? `?w=${width}` : ''}`;

/** Never makes a photo bigger. */
export function fitWithin(width: number, height: number, longest: number) {
  const scale = Math.min(1, longest / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export type ImageInfo = {
  type: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  /** Details from the camera, which can include where the photo was taken. */
  hasMetadata: boolean;
};

const ascii = (bytes: Uint8Array, at: number, length = 4) =>
  String.fromCharCode(...bytes.subarray(at, at + length));

function readWebp(bytes: Uint8Array, view: DataView): ImageInfo | null {
  let size: { width: number; height: number } | null = null;
  let hasMetadata = false;
  for (let at = 12; at + 8 <= bytes.length; ) {
    const name = ascii(bytes, at);
    const length = view.getUint32(at + 4, true);
    const data = at + 8;
    if (data + length > bytes.length) return null;
    if (name === 'EXIF' || name === 'XMP ') hasMetadata = true;
    if (name === 'VP8X' && length >= 10) {
      size = {
        width: (view.getUint32(data + 4, true) & 0xffffff) + 1,
        height: (view.getUint32(data + 6, true) >>> 8) + 1,
      };
    }
    if (name === 'VP8 ' && length >= 10) {
      size ??= {
        width: view.getUint16(data + 6, true) & 0x3fff,
        height: view.getUint16(data + 8, true) & 0x3fff,
      };
    }
    if (name === 'VP8L' && length >= 5 && bytes[data] === 0x2f) {
      const bits = view.getUint32(data + 1, true);
      size ??= { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    at = data + length + (length % 2);
  }
  return size && { type: 'image/webp', ...size, hasMetadata };
}

const EXIF_OR_XMP = 0xe1;
const IPTC = 0xed;
const START_OF_SCAN = 0xda;
const notFrames = new Set([0xc4, 0xc8, 0xcc]);

function readJpeg(bytes: Uint8Array, view: DataView): ImageInfo | null {
  let size: { width: number; height: number } | null = null;
  let hasMetadata = false;
  for (let at = 2; at + 4 <= bytes.length; ) {
    if (bytes[at] !== 0xff) return null;
    const marker = view.getUint8(at + 1);
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    if (marker === START_OF_SCAN) break;
    const length = view.getUint16(at + 2);
    if (length < 2 || at + 2 + length > bytes.length) return null;
    if (marker === EXIF_OR_XMP || marker === IPTC) hasMetadata = true;
    if (marker >= 0xc0 && marker <= 0xcf && !notFrames.has(marker) && length >= 7) {
      size = { height: view.getUint16(at + 5), width: view.getUint16(at + 7) };
    }
    at += 2 + length;
  }
  return size && { type: 'image/jpeg', ...size, hasMetadata };
}

/** Safari adds camera details even to a photo it has just redrawn. This cuts them out. */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const parts = [bytes.subarray(0, 2)];
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff && bytes[at + 1] !== START_OF_SCAN) {
    const marker = bytes[at + 1];
    const end = marker === 0xff ? at + 1 : at + 2 + view.getUint16(at + 2);
    if (marker !== EXIF_OR_XMP && marker !== IPTC) parts.push(bytes.subarray(at, end));
    at = end;
  }
  parts.push(bytes.subarray(at));
  const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

/** Reads what the file really is. A name or a type from a browser can say anything. */
export function readImage(bytes: Uint8Array): ImageInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let info: ImageInfo | null = null;
  if (bytes.length > 12 && ascii(bytes, 0) === 'RIFF' && ascii(bytes, 8) === 'WEBP') {
    info = readWebp(bytes, view);
  } else if (bytes.length > 4 && view.getUint16(0) === 0xffd8) {
    info = readJpeg(bytes, view);
  }
  return info && info.width > 0 && info.height > 0 ? info : null;
}
