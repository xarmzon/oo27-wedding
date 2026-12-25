import { FieldLabel } from '@oo27/ui/components/field';
import { Switch } from '@oo27/ui/components/switch';
import { SquadForm } from './forms.tsx';
import { ItemList } from './item-list.tsx';
import { type Content, useShowSquad } from './queries.ts';

export function SquadBlock({ content: { squad, squadVisible } }: { content: Content }) {
  const show = useShowSquad();
  return (
    <>
      <section className="rounded-2xl border bg-card p-4">
        <FieldLabel className="min-h-11 w-full items-center justify-between gap-4 has-data-checked:bg-transparent">
          Show “Meet the squad” on the site
          <Switch
            checked={squadVisible}
            onCheckedChange={(checked) => show.mutate(checked)}
            aria-describedby="squad-switch-help"
          />
        </FieldLabel>
        <p id="squad-switch-help" className="text-muted-foreground text-sm">
          {squadVisible
            ? 'Turn this off to hide the whole section.'
            : 'Guests won’t see the section. Everyone below is kept for when you turn it on again.'}{' '}
          The site changes after you publish.
        </p>
      </section>
      <ItemList
        kind="squad"
        rows={squad}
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
    </>
  );
}
