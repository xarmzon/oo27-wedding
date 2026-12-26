import type { Game } from '@oo27/core/enums';
import { useState } from 'react';
import { Leaderboard } from './leaderboard.tsx';
import { MemoryMatch } from './memory-match.tsx';
import type { PlayProps } from './play.tsx';
import { Puzzle } from './puzzle.tsx';
import { Quiz } from './quiz.tsx';
import { SaveScore } from './save-score.tsx';

export function Games({ quiz, perGame, puzzle, turnstileKey }: PlayProps) {
  const [board, setBoard] = useState<Game>('quiz');
  const save = (game: Game, value: number) => (
    <SaveScore
      game={game}
      value={value}
      total={perGame}
      turnstileKey={turnstileKey}
      onSaved={() => setBoard(game)}
    />
  );
  return (
    // On a wide screen the leaderboard fills the space under the quiz, which is much shorter than a photo.
    <div className="grid items-start gap-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
      <Quiz pool={quiz} perGame={perGame} save={(right) => save('quiz', right)} />
      <div className="grid gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Puzzle photos={puzzle} save={(moves) => save('puzzle', moves)} />
        <MemoryMatch save={(seconds) => save('memory', seconds)} />
      </div>
      <Leaderboard game={board} onChange={setBoard} />
    </div>
  );
}
