import bouquet from '@design/bouquet-watercolour.webp?w=320;620&format=avif;webp&as=picture';
import { Picture, preloadPicture } from './picture.tsx';

/** For a page where the flowers are the largest thing on the first screen. */
export const preloadBouquet = (sizes: string) => preloadPicture(bouquet, sizes);

/** The painted flower corner. It is drawn for the top left: flip it with `-scale-x-100` or `-scale-y-100`. */
export const Bouquet = ({
  className,
  eager,
  sizes = '(min-width: 768px) 25vw, 160px',
}: {
  className: string;
  eager?: boolean;
  sizes?: string;
}) => (
  <span aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
    <Picture
      source={bouquet}
      alt=""
      sizes={sizes}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority="low"
      className="h-auto w-full motion-safe:animate-sway"
    />
  </span>
);
