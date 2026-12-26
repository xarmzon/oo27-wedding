import { keptList } from '../site/kept.ts';

type Turn = {
  /** Stands for one person, so several people can vote on one phone. */
  id: string;
  /** What they chose, by question. */
  picks: Record<string, number>;
};

/** The turns taken on this phone, the latest first. */
export function turnList(key: string) {
  const { keep, useAll } = keptList<Turn>(
    key,
    ({ picks }) => typeof picks === 'object' && picks !== null,
    40,
  );
  const newTurn = (): Turn => ({ id: crypto.randomUUID(), picks: {} });
  let first: Turn | undefined;

  return function useTurns() {
    const turns = useAll();
    // Kept after the first vote, so a vote that fails is sent again by the same person.
    first ??= newTurn();
    const turn = turns[0] ?? first;
    return {
      turns,
      turn,
      pick: (question: string, choice: number) =>
        keep({ ...turn, picks: { ...turn.picks, [question]: choice } }),
      next: () => keep(newTurn()),
    };
  };
}
