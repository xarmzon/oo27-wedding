import type { getHome } from '@/server/home.ts';
import { Paper } from '../site/paper.tsx';
import { Portrait } from '../site/portrait.tsx';
import { useStrip } from '../site/use-strip.ts';

type Member = Awaited<ReturnType<typeof getHome>>['squad'][number];

/** Phones swipe through the squad. Wider screens show everyone, with a short last row in the middle. */
export function Squad({ members }: { members: Member[] }) {
  const { strip, look, allInView } = useStrip();
  if (members.length === 0) return null;
  return (
    <Paper id="squad" className="pt-14 pb-13 text-center lg:pt-27 lg:pb-25">
      <div className="mx-auto max-w-lg px-5.5 lg:max-w-225">
        <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
          The people behind us
        </p>
        <h2
          id="squad-title"
          className="mt-1.5 font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl"
        >
          Meet the squad
        </h2>
        <p className="mt-2.5 text-balance text-[15px] text-muted-foreground leading-normal lg:text-[19px]">
          The friends and family standing with us on the day.
        </p>
      </div>
      <ul
        ref={strip}
        onScroll={look}
        aria-labelledby="squad-title"
        // Safari can't scroll it with the arrow keys otherwise.
        tabIndex={allInView ? undefined : 0}
        className="mx-auto flex max-w-285 snap-x snap-mandatory scroll-px-5.5 gap-3 overflow-x-auto px-5.5 pt-6 pb-8 text-left outline-none [--row:3] focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:[scrollbar-width:none] sm:flex-wrap sm:justify-center sm:gap-4 sm:overflow-visible sm:pb-0 lg:px-5 lg:[--row:4]"
      >
        {members.map(({ id, role, name, line, imageKey, imageAlt }, index) => (
          <li
            key={id}
            className="w-50 flex-none snap-start rounded-3xl bg-card p-3 shadow-card first:ml-auto last:mr-auto sm:w-[calc((100%-(var(--row)-1)*1rem)/var(--row))] sm:scroll-rise sm:first:ml-0 sm:last:mr-0"
          >
            <Portrait
              imageKey={imageKey}
              imageAlt={imageAlt}
              title={name}
              text={role}
              index={index}
              sizes="(min-width: 1140px) 245px, (min-width: 1024px) 23vw, (min-width: 640px) 30vw, 176px"
            />
            <div className="px-1 pt-3 pb-1.5">
              <p className="break-words font-semibold text-plum-2 text-xs uppercase tracking-[0.14em]">
                {role}
              </p>
              <h3 className="mt-1 break-words font-bold text-lg leading-tight">{name}</h3>
              <p className="mt-1 break-words text-muted-foreground text-sm leading-[1.45]">
                {line}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p
        aria-hidden="true"
        className={`text-[13px] text-muted-foreground sm:hidden pointer-fine:hidden ${allInView ? 'invisible' : ''}`}
      >
        Swipe to meet everyone ›
      </p>
    </Paper>
  );
}
