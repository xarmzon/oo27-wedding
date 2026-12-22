import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { CircleCheckIcon, ImagePlusIcon } from 'lucide-react';
import { useState } from 'react';
import { BlockHeader } from '../content/block-header.tsx';
import { EditDrawer } from '../content/edit-drawer.tsx';
import { contentOptions } from '../content/queries.ts';
import { Img } from './img.tsx';
import { PhotoForm } from './photo-form.tsx';
import { countPhotos, type PhotoSlot, photoGroups } from './photo-slots.ts';
import { StorageMeter } from './storage-meter.tsx';

export function PhotosPage() {
  const { data } = useQuery(contentOptions());
  const [editing, setEditing] = useState<{ slot: PhotoSlot; hint: string } | null>(null);
  const close = () => setEditing(null);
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
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {slots.map((slot) => (
                <li key={slot.id ?? slot.target}>
                  <button
                    type="button"
                    className="grid w-full gap-2 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    onClick={() => setEditing({ slot, hint })}
                  >
                    {slot.photo.key ? (
                      <span className="relative">
                        <Img
                          photoKey={slot.photo.key}
                          alt=""
                          sizes="(min-width: 1024px) 220px, 45vw"
                          className="aspect-square w-full rounded-2xl bg-secondary object-cover"
                        />
                        <CircleCheckIcon
                          aria-hidden
                          className="absolute top-2 right-2 size-6 rounded-full bg-card text-primary"
                        />
                      </span>
                    ) : (
                      <span className="grid aspect-square place-content-center justify-items-center gap-1 rounded-2xl border border-dashed bg-card text-muted-foreground transition-colors hover:border-primary/50">
                        <ImagePlusIcon className="size-6" aria-hidden />
                        <span className="text-sm">Missing</span>
                      </span>
                    )}
                    <span className="line-clamp-2 break-words text-sm">
                      {slot.name}
                      {slot.photo.key && <span className="sr-only">Added</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      <EditDrawer open={editing !== null} close={close}>
        {editing && <PhotoForm {...editing} close={close} />}
      </EditDrawer>
    </div>
  );
}
