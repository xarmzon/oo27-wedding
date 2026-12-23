import { photoUrl, photoWidths } from '@oo27/core/photo-url';
import type { ComponentProps } from 'react';

type Props = Omit<ComponentProps<'img'>, 'src' | 'srcSet'> & {
  photoKey: string;
  alt: string;
  /** How wide it is on the page, such as `(min-width: 768px) 50vw, 100vw`. */
  sizes: string;
};

/** Every uploaded photo goes through this. If a resize fails, /media sends the stored photo. */
export const Img = ({ photoKey, alt, ...props }: Props) => (
  <img
    loading="lazy"
    decoding="async"
    {...props}
    alt={alt}
    src={photoUrl(photoKey, 960)}
    srcSet={photoWidths.map((width) => `${photoUrl(photoKey, width)} ${width}w`).join(', ')}
  />
);
