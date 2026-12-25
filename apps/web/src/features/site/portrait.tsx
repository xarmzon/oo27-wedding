import { Img } from '../photos/img.tsx';
import { Zoom } from '../viewer/zoom.tsx';
import { Bouquet } from './bouquet.tsx';

const corners = [
  '-top-3 -left-3',
  '-right-3 -bottom-3 -scale-100',
  '-top-3 -right-3 -scale-x-100',
  '-bottom-3 -left-3 -scale-y-100',
];

type Props = {
  imageKey: string | null;
  imageAlt: string;
  title: string;
  text?: string;
  sizes: string;
  index: number;
};

/** An upright photo in a row of them, or flowers until there is one. */
export const Portrait = ({ imageKey, imageAlt, title, text, sizes, index }: Props) =>
  imageKey ? (
    <Zoom title={title} text={text} className="block w-full rounded-xl">
      <Img
        photoKey={imageKey}
        alt={imageAlt}
        sizes={sizes}
        className="aspect-4/5 w-full rounded-xl bg-onion-50 object-cover"
      />
    </Zoom>
  ) : (
    <span className="relative block aspect-4/5 overflow-hidden rounded-xl bg-onion-50">
      <Bouquet className={`w-4/5 ${corners[index % corners.length]}`} sizes="256px" />
    </span>
  );
