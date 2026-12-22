import { gamesSearchSchema, gameTabs } from '@oo27/core/games';
import { Skeleton } from '@oo27/ui/components/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@oo27/ui/components/tabs';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { contentOptions } from '../content/queries.ts';
import { PhotoGrid } from '../photos/photo-grid.tsx';
import { puzzleGroup } from '../photos/photo-slots.ts';
import { LikelyTab } from './likely-tab.tsx';
import { PredictionsTab } from './predictions-tab.tsx';
import { QuizTab } from './quiz-tab.tsx';

const labels = {
  quiz: 'Quiz',
  puzzle: 'Puzzle',
  likely: 'More likely',
  predictions: 'Predictions',
};

export function GamesPage() {
  const { tab } = gamesSearchSchema.parse(useSearch({ from: '/admin/games' }));
  const navigate = useNavigate({ from: '/admin/games' });
  const { data: content } = useQuery(contentOptions());
  const puzzle = content && puzzleGroup(content);

  return (
    <Tabs
      value={tab}
      onValueChange={(chosen) => navigate({ search: { tab: chosen }, replace: true })}
      className="max-w-4xl gap-4"
    >
      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <TabsList className="w-full min-w-fit md:w-fit">
          {gameTabs.map((value) => (
            <TabsTrigger key={value} value={value} className="px-1.5 md:min-w-28">
              {labels[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {!content || !puzzle ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <>
          <TabsContent value="quiz" className="text-base">
            <QuizTab content={content} />
          </TabsContent>
          <TabsContent value="puzzle" className="grid gap-4 text-base">
            <p className="text-muted-foreground">
              Guests swap nine tiles to rebuild a photo, and get the next photo each round.{' '}
              {puzzle.hint}
            </p>
            <PhotoGrid slots={puzzle.slots} hint={puzzle.hint} />
          </TabsContent>
          <TabsContent value="likely" className="text-base">
            <LikelyTab rows={content.likely} />
          </TabsContent>
          <TabsContent value="predictions" className="text-base">
            <PredictionsTab content={content} />
          </TabsContent>
        </>
      )}
    </Tabs>
  );
}
