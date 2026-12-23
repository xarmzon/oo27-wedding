import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { refreshQueries } from './refresh.ts';

it('replaces a first load that began before the save', async () => {
  const queryClient = new QueryClient();
  let saved = 'old';
  const waiting: (() => void)[] = [];
  const observer = new QueryObserver(queryClient, {
    queryKey: ['wishes', 'approved'],
    queryFn: () => {
      const answer = saved;
      return new Promise<string>((resolve) => waiting.push(() => resolve(answer)));
    },
  });
  const stop = observer.subscribe(() => {});

  saved = 'new';
  const refreshed = refreshQueries(queryClient, ['wishes']);
  await expect.poll(() => waiting.length).toBe(2);
  for (const answer of waiting) answer();
  await refreshed;

  expect(observer.getCurrentResult().data).toBe('new');
  stop();
});
