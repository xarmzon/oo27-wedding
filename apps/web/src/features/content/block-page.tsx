import { type ContentBlock, contentBlockSchema, travelSearchSchema } from '@oo27/core/content';
import { buttonVariants } from '@oo27/ui/components/button';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { ArrowLeftIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { blocks } from './blocks.ts';
import { ColoursBlock, FaqBlock, MomentsBlock, NotesBlock, SquadBlock } from './list-blocks.tsx';
import { MemoriesBlock } from './memories-block.tsx';
import { type Content, contentOptions } from './queries.ts';
import { StoryBlock } from './story-block.tsx';
import { TravelBlock } from './travel-block.tsx';

export function BlockPage() {
  const { success, data: block } = contentBlockSchema.safeParse(
    useParams({ from: '/admin/content/$block' }).block,
  );
  const { data } = useQuery(contentOptions());
  if (!success) return <Navigate to="/admin/content" replace />;

  return (
    <div className="grid max-w-4xl gap-4">
      <div className="flex items-center gap-2">
        <Link
          to="/admin/content"
          aria-label="Back to all content"
          className={buttonVariants({ variant: 'ghost', size: 'icon', className: '-ml-2' })}
        >
          <ArrowLeftIcon />
        </Link>
        <h2 className="font-semibold text-lg">{blocks[block].title}</h2>
      </div>
      {data ? <Block block={block} content={data} /> : <Skeleton className="h-96 rounded-2xl" />}
    </div>
  );
}

function Block({ block, content }: { block: ContentBlock; content: Content }): ReactNode {
  const { tab } = travelSearchSchema.parse(useSearch({ from: '/admin/content/$block' }));
  const navigate = useNavigate({ from: '/admin/content/$block' });
  switch (block) {
    case 'story':
      return <StoryBlock content={content} />;
    case 'memories':
      return <MemoriesBlock rows={content.memories} />;
    case 'moments':
      return <MomentsBlock rows={content.moments} />;
    case 'squad':
      return <SquadBlock rows={content.squad} />;
    case 'faq':
      return <FaqBlock rows={content.faq} />;
    case 'travel':
      return (
        <TravelBlock
          content={content}
          tab={tab}
          onTab={(chosen) => navigate({ search: { tab: chosen }, replace: true })}
        />
      );
    case 'colours':
      return <ColoursBlock rows={content.colours} />;
    case 'notes':
      return <NotesBlock rows={content.notes} />;
  }
}
