import { cn } from '@oo27/ui/lib/utils';
import type { ReactNode } from 'react';

type Props = { title: string; note?: string; className?: string; children: ReactNode };

export function Panel({ title, note, className, children }: Props) {
  return (
    <section className={cn('grid content-start gap-4 rounded-2xl border bg-card p-4', className)}>
      <div>
        <h2 className="font-semibold">{title}</h2>
        {note && <p className="text-muted-foreground text-sm">{note}</p>}
      </div>
      {children}
    </section>
  );
}
