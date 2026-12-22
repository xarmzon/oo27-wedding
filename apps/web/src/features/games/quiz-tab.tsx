import { PER_GAME } from '@oo27/core/games';
import { CheckIcon } from 'lucide-react';
import { Choice } from '../admin/choice.tsx';
import { ItemList } from '../content/item-list.tsx';
import type { Content } from '../content/queries.ts';
import { QuizForm } from './forms.tsx';
import { useSavePerGame } from './queries.ts';

export function QuizTab({ content: { quiz, perGame } }: { content: Content }) {
  const save = useSavePerGame();
  const chosen = save.isPending ? save.variables : perGame;
  const showing = quiz.filter(({ visible }) => visible).length;
  const most = Math.max(perGame, Math.min(PER_GAME.max, showing));
  const choices = Array.from({ length: most - PER_GAME.min + 1 }, (_, i) => {
    const count = PER_GAME.min + i;
    return { value: String(count), label: `${count} questions` };
  });

  return (
    <div className="grid gap-4">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-4">
        <p className="min-w-0 flex-1 basis-60 text-muted-foreground">
          Each guest gets {chosen} questions, picked at random from the {showing} showing.
        </p>
        <Choice
          label="Questions per game"
          value={String(chosen)}
          options={choices}
          onChange={(value) => save.mutate(Number(value))}
        />
      </section>
      <ItemList
        kind="quiz"
        rows={quiz}
        noun="question"
        nameOf={({ question }) => question}
        mustStay={({ visible }) =>
          visible && showing <= perGame
            ? `A game asks ${perGame} questions, so ${perGame} must stay on the site. Add another first.`
            : null
        }
        form={(row, close) => <QuizForm row={row} close={close} />}
      >
        {({ question, options, correctIndex, feedback }) => (
          <>
            <h3 className="font-semibold">{question}</h3>
            <ul className="grid gap-0.5 text-sm">
              {options.map((option, i) => (
                <li
                  key={option}
                  className={`flex gap-2 ${i === correctIndex ? 'font-medium' : 'text-muted-foreground'}`}
                >
                  <span className="grid h-5 w-4 shrink-0 place-items-center">
                    {i === correctIndex && (
                      <CheckIcon aria-hidden className="size-4 text-primary" />
                    )}
                  </span>
                  <span className="min-w-0 break-words">
                    {option}
                    {i === correctIndex && <span className="sr-only"> (right answer)</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground text-sm">{feedback}</p>
          </>
        )}
      </ItemList>
    </div>
  );
}
