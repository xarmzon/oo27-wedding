import type { PackageForm as Values } from '@oo27/core/aso-ebi';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput } from '@oo27/core/numbers';
import { Badge } from '@oo27/ui/components/badge';
import { Button } from '@oo27/ui/components/button';
import { Drawer, DrawerContent } from '@oo27/ui/components/drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@oo27/ui/components/dropdown-menu';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  EllipsisIcon,
  EyeIcon,
  EyeOffIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import { useState } from 'react';
import { PackageForm } from './package-form.tsx';
import { type AsoPackage, packagesOptions, usePackageMutations } from './queries.ts';

export const toForm = (item: AsoPackage): Values => ({
  name: item.name,
  description: item.description,
  price: formatNumberInput(String(item.priceKobo / 100), 2),
  swatches: item.swatches,
  yardsPerUnit: String(item.yardsPerUnit ?? ''),
  stockLimit: String(item.stockLimit ?? ''),
  active: item.active,
});

export function PackagesTab({ isMobile }: { isMobile: boolean }) {
  const { data } = useQuery(packagesOptions());
  const { reorder } = usePackageMutations();
  const [editing, setEditing] = useState<AsoPackage | 'new' | null>(null);

  if (!data) return <Skeleton className="h-96 rounded-2xl" />;

  const move = (from: number, to: number) => {
    const ids = data.map(({ id }) => id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    reorder.mutate(ids);
  };

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">Guests see these in this order after you publish.</p>
        <Button onClick={() => setEditing('new')}>
          <PlusIcon />
          Add package
        </Button>
      </div>
      {data.length === 0 && (
        <p className="rounded-2xl border border-dashed bg-card px-6 py-16 text-center text-muted-foreground">
          There are no packages yet. Add the first one so guests can order.
        </p>
      )}
      <ol className="grid gap-3">
        {data.map((item, i) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border bg-card p-4"
          >
            <Swatches colours={item.swatches} />
            <div className="grid min-w-0 flex-1 basis-48 gap-1">
              <h2 className="flex flex-wrap items-center gap-2 font-semibold">
                {item.name}
                {!item.active && <Badge variant="outline">Hidden</Badge>}
              </h2>
              <p className="text-muted-foreground text-sm">{item.description}</p>
              <p className="text-sm">
                <strong>{formatNaira(item.priceKobo)}</strong> · <Taken item={item} />
              </p>
            </div>
            <div className="ml-auto flex">
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${item.name} up`}
                disabled={i === 0}
                focusableWhenDisabled
                className="data-disabled:opacity-40"
                onClick={() => move(i, i - 1)}
              >
                <ArrowUpIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Move ${item.name} down`}
                disabled={i === data.length - 1}
                focusableWhenDisabled
                className="data-disabled:opacity-40"
                onClick={() => move(i, i + 1)}
              >
                <ArrowDownIcon />
              </Button>
              <PackageMenu item={item} edit={() => setEditing(item)} />
            </div>
          </li>
        ))}
      </ol>
      <Drawer
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        swipeDirection={isMobile ? 'down' : 'right'}
      >
        <DrawerContent>
          {editing && (
            <PackageForm
              item={editing === 'new' ? undefined : editing}
              close={() => setEditing(null)}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function Taken({ item: { units, stockLimit } }: { item: AsoPackage }) {
  if (stockLimit === null) return `${units} ordered`;
  if (units >= stockLimit) return `Sold out, ${units} of ${stockLimit} ordered`;
  return `${units} of ${stockLimit} ordered`;
}

export function Swatches({ colours }: { colours: string[] }) {
  return (
    <div className="flex -space-x-3" aria-hidden>
      {colours.map((colour, i) => (
        <span
          key={i}
          className="size-10 rounded-full border-2 border-card shadow-sm"
          style={{ backgroundColor: colour }}
        />
      ))}
    </div>
  );
}

function PackageMenu({ item, edit }: { item: AsoPackage; edit: () => void }) {
  const { save, remove } = usePackageMutations();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Actions for ${item.name}`} />}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={edit}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() =>
            save.mutate({ id: item.id, form: { ...toForm(item), active: !item.active } })
          }
        >
          {item.active ? <EyeOffIcon /> : <EyeIcon />}
          {item.active ? 'Hide from the site' : 'Show on the site'}
        </DropdownMenuItem>
        {item.orders === 0 && (
          <DropdownMenuItem variant="destructive" onClick={() => remove.mutate(item.id)}>
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
