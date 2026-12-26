import type { Game } from '@oo27/core/enums';
import { queryOptions } from '@tanstack/react-query';
import { ask } from '../site/send.ts';

export const scoresQuery = (game: Game) =>
  queryOptions({
    queryKey: ['scores', game],
    queryFn: ({ signal }) => ask('scores', { game }, signal),
    staleTime: 30_000,
    retry: 1,
    // Offline it should fail and say so, not wait.
    networkMode: 'always',
  });
