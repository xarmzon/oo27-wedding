import type { ReactNode } from 'react';
import { HeartBurst } from '../site/heart-burst.tsx';

type Props = {
  id: string;
  kicker: string;
  title: string;
  text?: string;
  isWon?: boolean;
  className?: string;
  children: ReactNode;
};

export const GameCard = (props: Props) => {
  const { id, kicker, title, text, isWon, className = 'bg-card', children } = props;
  return (
    <section
      aria-labelledby={id}
      className={`relative rounded-3xl px-4.5 py-6 text-left shadow-card lg:p-6 ${className}`}
    >
      {isWon && <HeartBurst />}
      <div className="mb-4 text-center">
        <p className="font-semibold text-[13px] text-plum-2 uppercase tracking-[0.2em]">{kicker}</p>
        <h3
          id={id}
          className="mt-1.5 text-balance font-bold text-2xl leading-[1.15] tracking-[-0.03em]"
        >
          {title}
        </h3>
        {text && (
          <p className="mt-1.5 text-balance text-[15px] text-muted-foreground leading-normal">
            {text}
          </p>
        )}
      </div>
      {children}
    </section>
  );
};

export const mainButton = 'h-13 w-full rounded-[14px] font-bold text-base';
export const smallButton = 'h-11 rounded-full border-onion bg-card px-4 text-[15px]';
