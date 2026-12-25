import type { ContentBlock } from '@oo27/core/content';
import { FieldLabel } from '@oo27/ui/components/field';
import { Switch } from '@oo27/ui/components/switch';
import { blocks } from './blocks.ts';
import { type Content, useShowSection } from './queries.ts';

export function SectionSwitch({ block, content }: { block: ContentBlock; content: Content }) {
  const show = useShowSection(block);
  const isShown = !content.hiddenSections.includes(block);
  return (
    <section className="rounded-2xl border bg-card p-4">
      <FieldLabel className="min-h-11 w-full items-center justify-between gap-4 has-data-checked:bg-transparent">
        Show “{blocks[block].title}” on the site
        <Switch
          checked={isShown}
          onCheckedChange={(checked) => show.mutate(checked)}
          aria-describedby="section-switch-help"
        />
      </FieldLabel>
      <p id="section-switch-help" className="text-muted-foreground text-sm">
        {isShown
          ? 'Turn this off to hide the whole section, or use the eye to hide one card.'
          : 'Guests won’t see the section. Everything below is kept for when you turn it on again.'}{' '}
        The site changes after you publish.
      </p>
    </section>
  );
}
