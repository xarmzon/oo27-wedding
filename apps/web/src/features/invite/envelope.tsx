import seal from '@design/oo27-gold.png?w=160;320&format=avif;webp&as=picture';
import { Bouquet, preloadBouquet } from '../site/bouquet.tsx';
import { Picture } from '../site/picture.tsx';

/** They are faint, so phones take the small file, with less detail than their screens could show. */
const faintFlower = { eager: true, sizes: '110px' } as const;
const flower = 'opacity-40';

/** The seal is a link to the card, so it opens before the page's code has loaded. */
export function Envelope() {
  preloadBouquet(faintFlower.sizes);
  return (
    <div className="relative aspect-35/62 w-[min(350px,100%,calc((100svh-7rem)*35/62))] motion-safe:duration-900 motion-safe:ease-in-out perspective-[1400px] group-has-target:invisible group-has-target:translate-y-[60svh] group-has-target:opacity-0 motion-safe:transition-[translate,opacity,visibility] motion-safe:group-has-target:delay-300">
      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden rounded-[18px] bg-[#f8e8ee] shadow-[0_30px_60px_rgb(0_0_0/0.35)]"
      >
        <Bouquet
          {...faintFlower}
          className={`-bottom-2.5 -left-2.5 w-[57%] -scale-y-100 ${flower}`}
        />
        <Bouquet
          {...faintFlower}
          className={`-right-2.5 -bottom-2.5 w-[57%] -scale-100 ${flower}`}
        />
        <div className="absolute inset-0 drop-shadow-[0_-2px_3px_rgb(0_0_0/0.12)]">
          <div className="size-full bg-[#f1dce5]/85 [clip-path:polygon(0_100%,50%_47%,100%_100%)]" />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[58%] origin-top motion-safe:duration-800 motion-safe:ease-in-out group-has-target:rotate-x-180 motion-safe:transition-transform"
      >
        <div className="size-full drop-shadow-[0_3px_4px_rgb(0_0_0/0.15)]">
          <div className="size-full rounded-t-[18px] bg-[#fcf1f5] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
        </div>
        <div className="absolute inset-0 overflow-hidden rounded-t-[18px]">
          <Bouquet {...faintFlower} className={`top-0 left-0 w-[48.5%] ${flower}`} />
          <Bouquet {...faintFlower} className={`top-0 right-0 w-[48.5%] -scale-x-100 ${flower}`} />
        </div>
      </div>
      <div className="absolute top-[58%] left-1/2 aspect-square w-[33%] -translate-1/2 motion-safe:duration-500 group-has-target:scale-40 group-has-target:opacity-0 motion-safe:transition-[scale,opacity]">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-champagne motion-safe:animate-ring"
        />
        <a
          href="#open"
          aria-label="Open the invitation"
          className="absolute inset-0 flex items-center justify-center rounded-full bg-plum shadow-[0_6px_16px_rgb(0_0_0/0.35),inset_0_0_0_6px_#5e2443,inset_0_0_0_7px_#e7c9d7] outline-none focus-visible:ring-4 focus-visible:ring-plum-2"
        >
          <Picture
            source={seal}
            alt=""
            sizes="82px"
            loading="eager"
            className="h-auto w-[74%] drop-shadow-[0_0_0.5px_var(--color-champagne)] brightness-125"
          />
        </a>
      </div>
    </div>
  );
}
