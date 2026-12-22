import { contentBlocks, hasPlaceholder } from '@oo27/core/content';
import { Badge } from '@oo27/ui/components/badge';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRightIcon } from 'lucide-react';
import { blocks } from './blocks.ts';
import { type Content, contentOptions } from './queries.ts';

const placeholders = (content: Content, block: (typeof contentBlocks)[number]) => {
  const rows: object[] = [...content[block]];
  if (block === 'travel') rows.push(...content.travelTabs);
  if (block === 'story') rows.push({ quote: content.quote });
  return rows.filter(hasPlaceholder).length;
};

export function ContentPage() {
  const { data } = useQuery(contentOptions());
  if (!data) return <Skeleton className="h-96 rounded-2xl" />;
  const left = contentBlocks.reduce((all, block) => all + placeholders(data, block), 0);

  return (
    <div className="grid gap-4">
      <p className="text-muted-foreground">
        {left === 0
          ? 'All the text is filled in. '
          : `${left} ${left === 1 ? 'item still has' : 'items still have'} text in [brackets] to replace. `}
        Changes reach the site after you publish.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {contentBlocks.map((block) => {
          const { title, about, icon: Icon } = blocks[block];
          const count = placeholders(data, block);
          return (
            <li key={block}>
              <Link
                to="/admin/content/$block"
                params={{ block }}
                className="flex h-full items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="font-semibold">{title}</span>
                  <span className="text-muted-foreground text-sm">{about}</span>
                  {count > 0 && (
                    <Badge variant="secondary">
                      {count} {count === 1 ? 'placeholder' : 'placeholders'}
                    </Badge>
                  )}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {data[block].length}
                  <span className="sr-only"> items</span>
                </span>
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
