import { Button } from '@oo27/ui/components/button';
import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import { useQuery } from '@tanstack/react-query';
import { MergeIcon, PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { type Song, songsOptions } from './queries.ts';
import { ReviewList, type ReviewProps } from './review-list.tsx';
import { MergeForm, SongForm } from './song-forms.tsx';

type Open = { type: 'edit'; song: Song } | { type: 'merge'; songs: Song[]; clear: () => void };

export function SongsTab({ isMobile, ...props }: ReviewProps & { isMobile: boolean }) {
  const { data } = useQuery(songsOptions(props.search));
  const [open, setOpen] = useState<Open | null>(null);
  const close = () => setOpen(null);

  return (
    <>
      <ReviewList
        {...props}
        kind="songs"
        items={data}
        nameOf={({ title }) => title}
        itemActions={(song) => (
          <Button
            variant="ghost"
            aria-label={`Edit ${song.title}`}
            onClick={() => setOpen({ type: 'edit', song })}
          >
            <PencilIcon />
            Edit
          </Button>
        )}
        bulkActions={(songs, clear) =>
          songs.length > 1 && (
            <Button variant="ghost" onClick={() => setOpen({ type: 'merge', songs, clear })}>
              <MergeIcon />
              Merge
            </Button>
          )
        }
      >
        {(song) => (
          <>
            <h2 className="break-words font-semibold">{song.title}</h2>
            <p className="break-words">{song.artist}</p>
            <p className="break-words text-muted-foreground text-sm">
              {song.votes} {song.votes === 1 ? 'vote' : 'votes'}
              {song.suggestedBy && ` · suggested by ${song.suggestedBy}`}
            </p>
          </>
        )}
      </ReviewList>
      <Drawer
        open={open !== null}
        onOpenChange={(isOpen) => !isOpen && close()}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>
          {open?.type === 'edit' && <SongForm song={open.song} close={close} />}
          {open?.type === 'merge' && (
            <MergeForm
              songs={open.songs}
              merged={() => {
                open.clear();
                close();
              }}
            />
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}
