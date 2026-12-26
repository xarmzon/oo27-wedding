import { queryOptions } from '@tanstack/react-query';
import { ask } from '../site/send.ts';

const options = {
  staleTime: 30_000,
  retry: 1,
  // Offline it should fail and say so, not wait.
  networkMode: 'always',
} as const;

export const likelyQuery = queryOptions({
  queryKey: ['votes', 'likely'],
  queryFn: ({ signal }) => ask('likely', {}, signal),
  ...options,
});

export const revealedQuery = queryOptions({
  queryKey: ['votes', 'revealed'],
  queryFn: ({ signal }) => ask('predictions', {}, signal),
  ...options,
});
