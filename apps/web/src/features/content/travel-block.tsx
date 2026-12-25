import { tabFormSchema, travelFormSchema } from '@oo27/core/content';
import type { TravelTabKey } from '@oo27/core/enums';
import { Button } from '@oo27/ui/components/button';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { FilterButtons } from '../admin/filter-buttons.tsx';
import { EditDrawer } from './edit-drawer.tsx';
import { ItemList } from './item-list.tsx';
import { PlaceholderBadge } from './placeholder-badge.tsx';
import { type Content, type Item, useSaveItem, useSaveTab } from './queries.ts';

type Props = { content: Content; tab: TravelTabKey; onTab: (tab: TravelTabKey) => void };

export function TravelBlock({ content, tab, onTab }: Props) {
  const [open, setOpen] = useState(false);
  const current = content.travelTabs.find(({ key }) => key === tab);

  return (
    <>
      <FilterButtons
        label="Travel tab"
        value={tab}
        options={content.travelTabs.map(({ key, label }) => ({ value: key, label }))}
        onChange={onTab}
      />
      {current && (
        <section className="flex items-center gap-4 rounded-2xl border bg-card p-4">
          <div className="grid min-w-0 flex-1 gap-1 break-words">
            <h3 className="text-muted-foreground text-sm">Tip under “{current.label}”</h3>
            <p>{current.tip}</p>
            <PlaceholderBadge row={current} />
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Edit the ${current.label} tab`}
            onClick={() => setOpen(true)}
          >
            <PencilIcon />
          </Button>
        </section>
      )}
      <ItemList
        key={tab}
        kind="travel"
        rows={content.travel.filter(({ tabKey }) => tabKey === tab)}
        noun="item"
        nameOf={({ title }) => title}
        form={(row, close) => (
          <TravelForm row={row} tab={tab} cities={content.cities} close={close} />
        )}
      >
        {({ icon, title, meta, text, cityKey }) => (
          <div className="flex gap-4">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary font-semibold text-secondary-foreground text-sm"
            >
              {icon}
            </span>
            <div className="grid min-w-0 gap-1">
              <h3 className="font-semibold">{title}</h3>
              <p className="text-muted-foreground text-sm">
                {meta}
                {cityKey && ` · for guests from ${cityKey}`}
              </p>
              <p className="text-sm">{text}</p>
            </div>
          </div>
        )}
      </ItemList>
      <EditDrawer open={open} close={() => setOpen(false)}>
        {current && <TabForm tab={current} close={() => setOpen(false)} />}
      </EditDrawer>
    </>
  );
}

type TravelFormProps = {
  row: Item<'travel'> | undefined;
  tab: TravelTabKey;
  cities: string[];
  close: () => void;
};

function TravelForm({ row, tab, cities, close }: TravelFormProps) {
  const save = useSaveItem();
  const chosen = row?.cityKey ?? '';
  const form = useAppForm({
    defaultValues: {
      tabKey: tab,
      cityKey: chosen,
      icon: row?.icon ?? '',
      title: row?.title ?? '',
      meta: row?.meta ?? '',
      text: row?.text ?? '',
    },
    validators: { onChange: travelFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ kind: 'travel', id: row?.id, form: value });
      close();
    },
  });
  const options = [...new Set([...cities, chosen])].filter(Boolean);
  return (
    <form.AppForm>
      <DrawerForm draft={`travel:${row?.id ?? 'new'}`} title={`${row ? 'Edit' : 'Add'} item`}>
        <form.AppField name="title">
          {(field) => <field.TextField label="Title" required />}
        </form.AppField>
        <form.AppField name="meta">
          {(field) => (
            <field.TextField
              label="Short detail"
              required
              description="Such as the time it takes or the price."
            />
          )}
        </form.AppField>
        <form.AppField name="text">
          {(field) => <field.TextareaField label="Details" required />}
        </form.AppField>
        <form.AppField name="icon">
          {(field) => (
            <field.TextField
              label="Icon"
              required
              description="One emoji, a number or two letters."
            />
          )}
        </form.AppField>
        <form.AppField name="cityKey">
          {(field) => (
            <field.SelectField
              label="For guests from"
              description="Guests who picked this city see it highlighted."
              options={[
                { value: '', label: 'Everyone' },
                ...options.map((city) => ({ value: city, label: city })),
              ]}
            />
          )}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}

function TabForm({ tab, close }: { tab: Item<'travelTabs'>; close: () => void }) {
  const save = useSaveTab();
  const form = useAppForm({
    defaultValues: { label: tab.label, tip: tab.tip },
    validators: { onChange: tabFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync({ id: tab.id, form: value });
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft={`travel-tab:${tab.id}`} title="Edit tab">
        <form.AppField name="label">
          {(field) => <field.TextField label="Tab name" required />}
        </form.AppField>
        <form.AppField name="tip">
          {(field) => <field.TextareaField label="Tip" required />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
