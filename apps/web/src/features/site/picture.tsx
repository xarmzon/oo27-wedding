import type { ComponentProps } from 'react';
import { preload } from 'react-dom';

export type PictureSource = {
  sources: Record<string, string>;
  img: { src: string; w: number; h: number };
};

type Props = Omit<ComponentProps<'img'>, 'src' | 'srcSet'> & {
  source: PictureSource;
  alt: string;
  /** How wide it is on the page, such as `(min-width: 768px) 50vw, 100vw`. */
  sizes: string;
};

/** Asks for the main picture before the scripts. React does this by itself only outside a <picture>. */
export function preloadPicture({ sources, img }: PictureSource, sizes: string) {
  preload(img.src, {
    as: 'image',
    type: 'image/avif',
    imageSrcSet: sources.avif,
    imageSizes: sizes,
    fetchPriority: 'high',
  });
}

/** A picture that ships with the site. Photos from the admin use `Img` instead. */
export const Picture = ({ source, alt, sizes, ...props }: Props) => (
  <picture className="contents">
    {Object.entries(source.sources).map(([format, srcSet]) => (
      <source key={format} type={`image/${format}`} srcSet={srcSet} sizes={sizes} />
    ))}
    <img
      loading="lazy"
      decoding="async"
      width={source.img.w}
      height={source.img.h}
      {...props}
      alt={alt}
      src={source.img.src}
    />
  </picture>
);
