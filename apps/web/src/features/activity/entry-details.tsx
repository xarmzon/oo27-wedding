import { actionLabels, type Detail } from '@oo27/core/activity';
import { formatDayTime } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import {
  DrawerClose,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@oo27/ui/components/drawer';
import { areaName } from './activity-list.tsx';
import type { Entry } from './queries.ts';

export function EntryDetails({ entry }: { entry: Entry }) {
  return (
    <>
      <DrawerHeader>
        <DrawerTitle className="break-words">{entry.name}</DrawerTitle>
        <DrawerDescription className="break-words">
          {actionLabels[entry.action] ?? 'Changed'} in {areaName(entry.area)} by {entry.actor},{' '}
          {formatDayTime(entry.at)}
        </DrawerDescription>
      </DrawerHeader>
      <dl className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4">
        {entry.details.map((detail) => (
          <div key={detail.label} className="grid gap-2">
            <dt className="font-semibold">{detail.label}</dt>
            <Values {...detail} />
          </div>
        ))}
      </dl>
      <DrawerFooter className="border-t pt-4">
        <DrawerClose render={<Button variant="outline" />}>Close</DrawerClose>
      </DrawerFooter>
    </>
  );
}

function Values({ before, after }: Detail) {
  const only = before === undefined ? after : after === undefined ? before : undefined;
  if (only !== undefined) return <Value text={only} />;
  return (
    <>
      <Value name="Before" text={before} />
      <Value name="After" text={after} className="border-primary bg-secondary" />
    </>
  );
}

function Value({ name, text, className }: { name?: string; text?: string; className?: string }) {
  return (
    <dd className={`rounded-xl border px-3 py-2 ${className ?? ''}`}>
      {name && <span className="block text-muted-foreground text-xs">{name}</span>}
      <span className="whitespace-pre-line break-words">
        {text || <span className="text-muted-foreground">Empty</span>}
      </span>
    </dd>
  );
}
