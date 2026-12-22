import { Swatches } from '../admin/swatches.tsx';
import { ColourForm, FaqForm, MomentForm, NoteForm, SquadForm } from './forms.tsx';
import { ItemList } from './item-list.tsx';
import type { Item } from './queries.ts';

export const MomentsBlock = ({ rows }: { rows: Item<'moments'>[] }) => (
  <ItemList
    kind="moments"
    rows={rows}
    noun="moment"
    help="Captions for the photo strip. You’ll add the photos here soon."
    nameOf={({ caption }) => caption}
    form={(row, close) => <MomentForm row={row} close={close} />}
  >
    {({ caption }) => <p className="font-medium">{caption}</p>}
  </ItemList>
);

export const SquadBlock = ({ rows }: { rows: Item<'squad'>[] }) => (
  <ItemList
    kind="squad"
    rows={rows}
    noun="person"
    nameOf={({ name, role }) => `${name}, ${role}`}
    form={(row, close) => <SquadForm row={row} close={close} />}
  >
    {({ role, name, line }) => (
      <>
        <p className="text-muted-foreground text-sm">{role}</p>
        <h3 className="font-semibold">{name}</h3>
        <p className="text-sm">{line}</p>
      </>
    )}
  </ItemList>
);

export const FaqBlock = ({ rows }: { rows: Item<'faq'>[] }) => (
  <ItemList
    kind="faq"
    rows={rows}
    noun="question"
    nameOf={({ question }) => question}
    form={(row, close) => <FaqForm row={row} close={close} />}
  >
    {({ question, answer }) => (
      <>
        <h3 className="font-semibold">{question}</h3>
        <p className="whitespace-pre-line text-muted-foreground text-sm">{answer}</p>
      </>
    )}
  </ItemList>
);

export const ColoursBlock = ({ rows }: { rows: Item<'colours'>[] }) => (
  <ItemList
    kind="colours"
    rows={rows}
    noun="colour"
    nameOf={({ role }) => role}
    form={(row, close) => <ColourForm row={row} close={close} />}
  >
    {({ role, name, hexes }) => (
      <div className="flex items-center gap-4">
        <Swatches colours={hexes} />
        <div className="min-w-0">
          <h3 className="font-semibold">{role}</h3>
          <p className="text-muted-foreground text-sm">{name}</p>
        </div>
      </div>
    )}
  </ItemList>
);

export const NotesBlock = ({ rows }: { rows: Item<'notes'>[] }) => (
  <ItemList
    kind="notes"
    rows={rows}
    noun="note"
    help="Please check the accents and dots on the Yoruba notes."
    nameOf={({ text }) => text}
    form={(row, close) => <NoteForm row={row} close={close} />}
  >
    {({ text }) => <p>{text}</p>}
  </ItemList>
);
