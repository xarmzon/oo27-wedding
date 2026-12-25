import { contentBlocks, hasPlaceholder } from '@oo27/core/content';
import { Badge } from '@oo27/ui/components/badge';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRightIcon, ImagesIcon } from 'lucide-react';
import { countPhotos } from '../photos/photo-slots.ts';
import { type Block, blocks } from './blocks.ts';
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

  const photos = countPhotos(data);

  return (
    <div className="grid gap-4">
      <p className="text-muted-foreground">
        {left === 0
          ? 'All the text is filled in. '
          : `${left} ${left === 1 ? 'item still has' : 'items still have'} text in [brackets] to replace. `}
        Changes reach the site after you publish.
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <li>
          <Link to="/admin/content/photos" className={card}>
            <CardText
              title="Photos"
              about="Every photo, and which are missing"
              icon={ImagesIcon}
              badge={photos.missing > 0 && `${photos.missing} missing`}
              total={photos.total}
            />
          </Link>
        </li>
        {contentBlocks.map((block) => {
          const count = placeholders(data, block);
          return (
            <li key={block}>
              <Link to="/admin/content/$block" params={{ block }} className={card}>
                <CardText
                  {...blocks[block]}
                  badge={count > 0 && `${count} ${count === 1 ? 'placeholder' : 'placeholders'}`}
                  isHidden={block === 'squad' && !data.squadVisible}
                  total={data[block].length}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const card =
  'flex h-full items-center gap-4 rounded-2xl border bg-card p-4 transition-colors hover:border-primary/40';

type CardProps = Block & { badge: string | false; isHidden?: boolean; total: number };

const CardText = ({ title, about, icon: Icon, badge, isHidden, total }: CardProps) => (
  <>
    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
      <Icon className="size-5" aria-hidden />
    </span>
    <span className="grid min-w-0 flex-1 gap-1">
      <span className="font-semibold">{title}</span>
      <span className="text-muted-foreground text-sm">{about}</span>
      <span className="flex flex-wrap gap-2 empty:hidden">
        {badge && <Badge variant="secondary">{badge}</Badge>}
        {isHidden && <Badge variant="outline">Hidden</Badge>}
      </span>
    </span>
    <span className="text-muted-foreground tabular-nums">
      {total}
      <span className="sr-only"> items</span>
    </span>
    <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
  </>
);
