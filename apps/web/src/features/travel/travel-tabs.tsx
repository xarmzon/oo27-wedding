import { Tabs, TabsContent, TabsList, TabsTrigger } from '@oo27/ui/components/tabs';
import { useState, useSyncExternalStore } from 'react';
import type { getHome } from '@/server/home.ts';
import { noAnswers, onAnswers, readAnswers } from '../join/answers.ts';

type Tab = Awaited<ReturnType<typeof getHome>>['travel'][number];

export function TravelTabs({ tabs }: { tabs: Tab[] }) {
  const answers = useSyncExternalStore(onAnswers, readAnswers, () => noAnswers);
  const [picked, setPicked] = useState<string | null>(null);

  const cities = answers.map(({ form }) => form.fromCity);
  const theirs = tabs.find(({ items }) =>
    items.some(({ cityKey }) => cityKey && cityKey === cities[0]),
  );
  return (
    <Tabs
      value={picked ?? theirs?.key ?? tabs[0]?.key}
      onValueChange={setPicked}
      className="scroll-rise gap-4 rounded-3xl bg-card px-4.5 py-5.5 text-left shadow-card"
    >
      <TabsList
        aria-label="Travel guide"
        className="grid w-full grid-cols-2 gap-1 rounded-[18px] bg-onion-50 p-1 lg:flex lg:rounded-full"
      >
        {tabs.map(({ key, label }) => (
          <TabsTrigger
            key={key}
            value={key}
            className="h-auto min-h-11 min-w-0 whitespace-normal rounded-[14px] px-2 font-semibold text-[15px] leading-tight data-active:bg-card data-active:text-plum lg:rounded-full"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map(({ key, tip, items }) => (
        <TabsContent
          key={key}
          value={key}
          keepMounted
          className="rounded-[18px] focus-visible:ring-3 focus-visible:ring-ring"
        >
          <ul className="grid gap-2.5 lg:grid-cols-2">
            {items.map((item) => (
              <Way
                key={item.id}
                {...item}
                isTheirs={item.cityKey !== null && cities.includes(item.cityKey)}
              />
            ))}
          </ul>
          {tip && (
            <p className="mt-3.5 break-words rounded-[14px] bg-blush px-3.5 py-3 text-plum leading-normal">
              <strong>Tip:</strong> {tip}
            </p>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}

function Way({ icon, title, meta, text, isTheirs }: Tab['items'][number] & { isTheirs: boolean }) {
  return (
    <li
      className={`flex gap-3.5 rounded-[18px] border p-4 ${isTheirs ? 'border-onion bg-blush ring-1 ring-onion' : 'border-onion-50 bg-ivory'}`}
    >
      <span
        aria-hidden="true"
        className="grid size-10 flex-none place-items-center overflow-hidden rounded-[12px] bg-plum font-extrabold text-[15px] text-champagne"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1 break-words">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h3 className="min-w-0 font-bold text-[17px]">{title}</h3>
          <p className="min-w-0 font-bold text-plum-2 text-sm">{meta}</p>
        </div>
        <p className="mt-1 text-muted-foreground text-sm leading-normal">{text}</p>
        {isTheirs && (
          <p className="mt-2 inline-block rounded-full bg-plum px-2.5 py-0.5 font-semibold text-ivory text-xs">
            For you
          </p>
        )}
      </div>
    </li>
  );
}
