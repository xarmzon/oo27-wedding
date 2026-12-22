import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { BlockHeader } from '../content/block-header.tsx';
import { contentOptions } from '../content/queries.ts';
import { PhotoGrid } from './photo-grid.tsx';
import { countPhotos, photoGroups } from './photo-slots.ts';
import { StorageMeter } from './storage-meter.tsx';

export function PhotosPage() {
  const { data } = useQuery(contentOptions());
  const count = data && countPhotos(data);

  return (
    <div className="grid max-w-4xl gap-6">
      <BlockHeader title="Photos" />
      <section className="grid gap-4 rounded-2xl border bg-card p-4">
        <p aria-live="polite">
          {count &&
            (count.missing === 0
              ? 'Every photo is in.'
              : `${count.added} of ${count.total} photos added, ${count.missing} to go.`)}
        </p>
        <StorageMeter />
      </section>
      {!data && <Skeleton className="h-96 rounded-2xl" />}
      {data &&
        photoGroups(data).map(({ title, hint, slots }) => (
          <section key={title} className="grid gap-3">
            <div>
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground text-sm">{hint}</p>
            </div>
            <PhotoGrid slots={slots} hint={hint} />
          </section>
        ))}
    </div>
  );
}
