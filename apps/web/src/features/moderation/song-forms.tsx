import { songFormSchema, type SongForm as Values } from '@oo27/core/moderation';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { type Song, useMergeSongs, useUpdateSong } from './queries.ts';

export function SongForm({ song, close }: { song: Song; close: () => void }) {
  const update = useUpdateSong();
  const defaultValues: Values = { title: song.title, artist: song.artist };
  const form = useAppForm({
    defaultValues,
    validators: { onChange: songFormSchema },
    onSubmit: async ({ value }) => {
      await update.mutateAsync({ id: song.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm
        draft={`song:${song.id}`}
        title="Edit song"
        description="Fix the spelling before it goes on the site."
      >
        <form.AppField name="title">
          {(field) => <field.TextField label="Title" required />}
        </form.AppField>
        <form.AppField name="artist">
          {(field) => <field.TextField label="Artist" required />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

type MergeProps = { songs: Song[]; merged: () => void };

export function MergeForm({ songs, merged }: MergeProps) {
  const merge = useMergeSongs();
  const mostVoted = songs.reduce((best, song) => (song.votes > best.votes ? song : best));
  const form = useAppForm({
    defaultValues: { keep: mostVoted.id },
    onSubmit: async ({ value }) => {
      await merge.mutateAsync({ keep: value.keep, ids: songs.map(({ id }) => id) });
      merged();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm
        draft={null}
        title={`Merge ${songs.length} songs`}
        description="Their votes go to the song you keep, and the others are removed. This can’t be undone."
        save="Merge songs"
        loadingText="Merging…"
      >
        <form.AppField name="keep">
          {(field) => (
            <field.SelectField
              label="Song to keep"
              required
              description="Someone who voted for more than one counts once."
              options={songs.map(({ id, title, artist, votes }) => ({
                value: id,
                label: `${title}, ${artist} (${votes})`,
              }))}
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
