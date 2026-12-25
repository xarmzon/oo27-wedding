import { quoteFormSchema } from '@oo27/core/content';
import { Button } from '@oo27/ui/components/button';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { EditDrawer } from './edit-drawer.tsx';
import { StoryForm } from './forms.tsx';
import { ItemList } from './item-list.tsx';
import { PlaceholderBadge } from './placeholder-badge.tsx';
import { type Content, useSaveQuote } from './queries.ts';

export function StoryBlock({ content }: { content: Content }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ItemList
        kind="story"
        rows={content.story}
        noun="milestone"
        help="Guests read these from top to bottom."
        nameOf={({ title }) => title}
        form={(row, close) => <StoryForm row={row} close={close} />}
      >
        {({ eyebrow, title, text }) => (
          <>
            <p className="text-muted-foreground text-sm">{eyebrow}</p>
            <h3 className="font-semibold">{title}</h3>
            <p className="line-clamp-3 text-sm">{text}</p>
          </>
        )}
      </ItemList>
      <section className="flex items-center gap-4 rounded-2xl border bg-card p-4">
        <div className="grid min-w-0 flex-1 gap-1">
          <h3 className="text-muted-foreground text-sm">Quote at the end of the story</h3>
          <p className="break-words font-medium">{content.quote}</p>
          <PlaceholderBadge row={{ quote: content.quote }} />
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Edit the quote"
          onClick={() => setOpen(true)}
        >
          <PencilIcon />
        </Button>
      </section>
      <EditDrawer open={open} close={() => setOpen(false)}>
        <QuoteForm quote={content.quote} close={() => setOpen(false)} />
      </EditDrawer>
    </>
  );
}

function QuoteForm({ quote, close }: { quote: string; close: () => void }) {
  const save = useSaveQuote();
  const form = useAppForm({
    defaultValues: { quote },
    validators: { onChange: quoteFormSchema },
    onSubmit: async ({ value }) => {
      await save.mutateAsync(value.quote);
      close();
    },
  });
  return (
    <form.AppForm>
      <DrawerForm draft="quote" title="Edit quote">
        <form.AppField name="quote">
          {(field) => <field.TextareaField label="Quote" required />}
        </form.AppField>
      </DrawerForm>
    </form.AppForm>
  );
}
