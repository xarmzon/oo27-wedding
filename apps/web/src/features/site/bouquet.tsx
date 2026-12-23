import bouquet from '@design/bouquet-watercolour.webp?w=320;620&format=avif;webp&as=picture';
import { Picture } from './picture.tsx';

/** The painted flower corner. It is drawn for the top left: flip it with `-scale-x-100` or `-scale-y-100`. */
export const Bouquet = ({ className, eager }: { className: string; eager?: boolean }) => (
  <span aria-hidden="true" className={`pointer-events-none absolute ${className}`}>
    <Picture
      source={bouquet}
      alt=""
      sizes="(min-width: 768px) 25vw, 160px"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority="low"
      className="h-auto w-full motion-safe:animate-sway"
    />
  </span>
);
