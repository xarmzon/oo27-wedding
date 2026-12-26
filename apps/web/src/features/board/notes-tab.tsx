import { type BoardSearch, findNotes, type Note, splitNote } from '@oo27/core/board';
import { formatAgo } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import {
  EllipsisIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  SquareKanbanIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState } from 'react';
import { SearchBox } from '../admin/search-box.tsx';
import type { OpenDialog } from './board-dialogs.tsx';
import { useBoardMutations } from './queries.ts';

type Props = {
  notes: Note[];
  q: string | undefined;
  onChange: (change: Partial<BoardSearch>) => void;
  open: OpenDialog;
};

export function NotesTab({ notes, q, onChange, open }: Props) {
  const [text, setText] = useState(q ?? '');
  const found = findNotes(notes, q);

  if (notes.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
        <p className="max-w-md text-balance text-muted-foreground">
          No notes yet. Keep ideas, questions and phone calls here, and turn one into a card when
          there is something to do.
        </p>
        <Button onClick={() => open({ type: 'note' })}>Write the first note</Button>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      <div className="flex">
        <SearchBox
          text={text}
          onText={setText}
          searched={q ?? ''}
          onSearch={(q) => onChange({ q })}
          placeholder="Any word in a note"
        />
      </div>
      {found.length === 0 ? (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="text-muted-foreground">No notes match what you’re looking for.</p>
          <Button
            onClick={() => {
              setText('');
              onChange({ q: undefined });
            }}
          >
            Show every note
          </Button>
        </div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {found.map((note) => (
            <li key={note.id}>
              <NoteCard note={note} open={open} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NoteCard({ note, open }: { note: Note; open: OpenDialog }) {
  const { pinNote } = useBoardMutations();
  const { heading, rest } = splitNote(note.text);
  return (
    <article className="relative flex h-full flex-col gap-2 rounded-2xl border bg-card p-4 transition-colors hover:border-ring has-[h2_button:focus-visible]:border-ring has-[h2_button:focus-visible]:ring-3 has-[h2_button:focus-visible]:ring-ring/50">
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 pt-1.5 font-semibold">
          <button
            type="button"
            className="line-clamp-3 w-full cursor-pointer break-words text-left outline-none after:absolute after:inset-0 after:rounded-2xl"
            onClick={() => open({ type: 'note', note })}
          >
            {heading}
          </button>
        </h2>
        <div className="relative -mt-1 -mr-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="ghost" size="icon" aria-label={`Actions for ${heading}`} />}
            >
              <EllipsisIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem
                onClick={() => pinNote.mutate({ id: note.id, pinned: !note.pinned })}
              >
                {note.pinned ? <PinOffIcon /> : <PinIcon />}
                {note.pinned ? 'Unpin' : 'Pin to the top'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => open({ type: 'note', note })}>
                <PencilIcon />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => open({ type: 'task', note })}>
                <SquareKanbanIcon />
                Make it a card
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => open({ type: 'delete-note', note })}
              >
                <Trash2Icon />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {rest && <p className="line-clamp-6 whitespace-pre-line break-words">{rest}</p>}
      <p className="mt-auto flex items-center gap-1.5 pt-1 text-muted-foreground text-sm">
        {note.pinned && (
          <>
            <PinIcon aria-hidden className="size-3.5" />
            Pinned ·
          </>
        )}
        <span>Written {formatAgo(note.updatedAt).toLowerCase()}</span>
      </p>
    </article>
  );
}
