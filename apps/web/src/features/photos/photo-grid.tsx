import { CircleCheckIcon, ImagePlusIcon } from 'lucide-react';
import { useState } from 'react';
import { EditDrawer } from '../content/edit-drawer.tsx';
import { Img } from './img.tsx';
import { PhotoForm } from './photo-form.tsx';
import type { PhotoSlot } from './photo-slots.ts';

export function PhotoGrid({ slots, hint }: { slots: PhotoSlot[]; hint: string }) {
  const [editing, setEditing] = useState<PhotoSlot | null>(null);
  const close = () => setEditing(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {slots.map((slot) => (
          <li key={slot.id ?? slot.target}>
            <button
              type="button"
              className="grid w-full gap-2 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              onClick={() => setEditing(slot)}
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
      <EditDrawer open={editing !== null} close={close}>
        {editing && <PhotoForm slot={editing} hint={hint} close={close} />}
      </EditDrawer>
    </>
  );
}
