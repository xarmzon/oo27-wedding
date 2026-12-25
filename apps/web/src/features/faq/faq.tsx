import { linkParts } from '@oo27/core/links';
import { ChevronDown } from 'lucide-react';
import type { getHome } from '@/server/home.ts';
import { Paper } from '../site/paper.tsx';

type Question = Awaited<ReturnType<typeof getHome>>['faq'][number];

export function Faq({ questions }: { questions: Question[] }) {
  if (questions.length === 0) return null;
  return (
    <Paper id="faq" className="px-5.5 pt-14 pb-13 text-center lg:pt-27 lg:pb-25">
      <div className="mx-auto max-w-lg lg:max-w-190">
        <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">
          Good to know
        </p>
        <h2 className="mt-1.5 text-balance font-bold text-3xl leading-[1.1] tracking-[-0.03em] lg:text-5xl">
          Questions, answered
        </h2>
        <p className="mt-2.5 mb-6 text-[15px] text-muted-foreground leading-normal lg:text-[19px]">
          Tap a question to open it.
        </p>
        <div className="divide-y divide-onion-50 rounded-3xl bg-card px-4 py-1.5 text-left shadow-card lg:px-5">
          {questions.map(({ id, question, answer }) => (
            <details key={id} className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-1 py-4 outline-none hover:text-plum-2 focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <h3 className="min-w-0 break-words font-semibold text-[17px] leading-snug lg:text-lg">
                  {question}
                </h3>
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 flex-none text-plum-2 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <p className="whitespace-pre-line break-words px-1 pb-4.5 text-[15px] text-muted-foreground leading-relaxed">
                {linkParts(answer).map(({ text, href }, index) =>
                  href ? (
                    <a
                      key={index}
                      href={href}
                      className="rounded font-semibold text-plum underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
                    >
                      {text}
                    </a>
                  ) : (
                    text
                  ),
                )}
              </p>
            </details>
          ))}
        </div>
      </div>
    </Paper>
  );
}
