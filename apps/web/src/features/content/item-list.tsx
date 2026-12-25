import { type ListKind, type VisibleKind, visibleKinds } from '@oo27/core/content';
import { Badge } from '@oo27/ui/components/badge';
import { Button } from '@oo27/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { EllipsisIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { MoveButtons } from '../admin/move-buttons.tsx';
import { Thumb } from '../photos/thumb.tsx';
import { EditDrawer } from './edit-drawer.tsx';
import { PlaceholderBadge } from './placeholder-badge.tsx';
import { useItemMutations } from './queries.ts';
import { VisibleButton } from './visible-button.tsx';

type Row = { id: string; visible?: boolean; imageKey?: string | null; imageAlt?: string };

type Props<Item extends Row> = {
  kind: ListKind;
  rows: Item[];
  /** What one is called, such as “question”. */
  noun: string;
  help?: string;
  nameOf: (row: Item) => string;
  /** The row's text. */
  children: (row: Item) => ReactNode;
  /** The form in the drawer. It has no row when adding. */
  form: (row: Item | undefined, close: () => void) => ReactNode;
  /** More menu items. */
  menu?: (row: Item) => ReactNode;
  /** Why this row can't be hidden or deleted now. */
  mustStay?: (row: Item) => string | null;
};

const canHide = (kind: ListKind): kind is ListKind & VisibleKind =>
  visibleKinds.some((visible) => visible === kind);

export function ItemList<Item extends Row>(props: Props<Item>) {
  const { kind, rows, noun, help, nameOf } = props;
  const { reorder, remove } = useItemMutations(kind);
  const [editing, setEditing] = useState<Item | 'new' | null>(null);
  const close = () => setEditing(null);
  const ids = rows.map(({ id }) => id);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {help && <p className="min-w-0 flex-1 basis-60 text-muted-foreground">{help}</p>}
        <Button className="sm:ml-auto" onClick={() => setEditing('new')}>
          <PlusIcon />
          Add {noun}
        </Button>
      </div>
      {rows.length === 0 && (
        <p className="rounded-2xl border border-dashed bg-card px-6 py-16 text-center text-muted-foreground">
          Nothing here yet, so this part of the site stays empty.
        </p>
      )}
      <ol className="grid gap-3">
        {rows.map((row, i) => {
          const name = nameOf(row);
          return (
            <li
              key={row.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4"
            >
              {row.imageKey !== undefined && (
                <Thumb row={{ imageKey: row.imageKey, imageAlt: row.imageAlt ?? '' }} />
              )}
              <div className="grid min-w-0 flex-1 basis-40 gap-1 break-words">
                {props.children(row)}
                <div className="flex flex-wrap gap-2 empty:hidden">
                  <PlaceholderBadge row={row} />
                  {row.visible === false && <Badge variant="outline">Hidden</Badge>}
                </div>
              </div>
              <div className="flex w-full flex-wrap justify-between lg:w-auto">
                <MoveButtons name={name} index={i} ids={ids} onMove={reorder.mutate} />
                <div className="ml-auto flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${name}`}
                    onClick={() => setEditing(row)}
                  >
                    <PencilIcon />
                  </Button>
                  {canHide(kind) && (
                    <VisibleButton
                      kind={kind}
                      row={{ id: row.id, visible: row.visible !== false }}
                      name={name}
                      mustStay={props.mustStay?.(row)}
                    />
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon" aria-label={`More for ${name}`} />
                      }
                    >
                      <EllipsisIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      {props.menu?.(row)}
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => {
                          const reason = props.mustStay?.(row);
                          if (reason) toast.error(reason);
                          else remove.mutate({ id: row.id, name });
                        }}
                      >
                        <Trash2Icon />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <EditDrawer open={editing !== null} close={close}>
        {props.form(editing === 'new' || editing === null ? undefined : editing, close)}
      </EditDrawer>
    </div>
  );
}
