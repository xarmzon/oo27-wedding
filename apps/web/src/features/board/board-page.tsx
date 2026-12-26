import { type BoardSearch, boardSearchSchema, boardTabs } from '@oo27/core/board';
import { Button } from '@oo27/ui/components/button';
import { useSidebar } from '@oo27/ui/components/sidebar';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@oo27/ui/components/tabs';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { type BoardDialog, BoardDialogs } from './board-dialogs.tsx';
import { BoardTab } from './board-tab.tsx';
import { NotesTab } from './notes-tab.tsx';
import { boardOptions, useBoardMutations } from './queries.ts';
import { cardId } from './task-card.tsx';
import type { MoveTask } from './task-menu.tsx';

const tabLabels = { board: 'Board', notes: 'Notes' };

export function BoardPage() {
  const { tab, ...search } = boardSearchSchema.parse(useSearch({ from: '/admin/board' }));
  const navigate = useNavigate({ from: '/admin/board' });
  const { isMobile } = useSidebar();
  const { data: board } = useQuery(boardOptions());
  const { move: moveTask } = useBoardMutations();
  const [dialog, setDialog] = useState<BoardDialog | null>(null);
  const go = (values: Partial<BoardSearch>) =>
    navigate({ search: { tab, ...search, ...values }, replace: true, resetScroll: false });

  const move: MoveTask = (task, status) => {
    if (status === 'blocked') return setDialog({ type: 'block', task });
    moveTask.mutate({ task, status });
    // The card is drawn again in another column, which would lose the keyboard's place.
    if (!search.card) setTimeout(() => document.getElementById(cardId(task.id))?.focus(), 300);
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(chosen) => go({ tab: chosen, q: undefined })}
      className="min-w-0 gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabsList className="w-full md:w-fit">
          {boardTabs.map((value) => (
            <TabsTrigger key={value} value={value} className="md:min-w-28">
              {tabLabels[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        <Button
          className="w-full md:w-auto"
          disabled={!board}
          onClick={() =>
            setDialog(
              tab === 'notes'
                ? { type: 'note' }
                : { type: 'task', status: isMobile ? search.status : 'todo' },
            )
          }
        >
          <PlusIcon />
          {tab === 'notes' ? 'Write a note' : 'Add card'}
        </Button>
      </div>
      {board ? (
        <>
          <TabsContent value="board" className="min-w-0 text-base">
            <BoardTab
              tasks={board.tasks}
              search={search}
              onChange={go}
              move={move}
              open={setDialog}
              isMobile={isMobile}
            />
          </TabsContent>
          <TabsContent value="notes" className="text-base">
            <NotesTab notes={board.notes} q={search.q} onChange={go} open={setDialog} />
          </TabsContent>
          <BoardDialogs
            dialog={dialog}
            card={board.tasks.find(({ id }) => id === search.card)}
            move={move}
            open={setDialog}
            close={() => setDialog(null)}
            closeAll={() => {
              setDialog(null);
              if (search.card) go({ card: undefined });
            }}
            isMobile={isMobile}
          />
        </>
      ) : (
        <Skeleton className="h-96 rounded-2xl" />
      )}
    </Tabs>
  );
}
