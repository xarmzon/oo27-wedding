import { type BoardSearch, columnsOf, doerLabels, type Task } from '@oo27/core/board';
import { moneyOn } from '@oo27/core/board-money';
import type { TaskStatus } from '@oo27/core/enums';
import { optionsOf, sideLabels } from '@oo27/core/expenses';
import { Button } from '@oo27/ui/components/button';
import { cn } from '@oo27/ui/lib/utils';
import { type DragEvent, useState } from 'react';
import { Choice } from '../admin/choice.tsx';
import { ClearFilters } from '../admin/clear-filters.tsx';
import { FilterButtons } from '../admin/filter-buttons.tsx';
import { SearchBox } from '../admin/search-box.tsx';
import type { Money } from '../money/queries.ts';
import type { OpenDialog } from './board-dialogs.tsx';
import { TaskCard } from './task-card.tsx';
import { type MoveTask, statusIcons } from './task-menu.tsx';

type Search = Omit<BoardSearch, 'tab'>;
type Props = {
  tasks: Task[];
  money: Money;
  search: Search;
  onChange: (change: Partial<Search>) => void;
  move: MoveTask;
  open: OpenDialog;
  isMobile: boolean;
};

export function BoardTab({ tasks, money, search, onChange, move, open, isMobile }: Props) {
  const [text, setText] = useState(search.q ?? '');
  const [dragged, setDragged] = useState<string | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const columns = columnsOf(tasks, search, new Date());
  const isFiltered = Boolean(search.q || search.side || search.doer);
  const isEmpty = columns.every((column) => column.tasks.length === 0);
  const clear = () => {
    setText('');
    onChange({ q: undefined, side: undefined, doer: undefined });
  };
  const drag = (id: string | null) => {
    setDragged(id);
    setOver(null);
  };
  const dropOn = (status: TaskStatus) => {
    const task = tasks.find(({ id }) => id === dragged);
    drag(null);
    if (task && task.status !== status) move(task, status);
  };

  if (tasks.length === 0) {
    return (
      <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
        <p className="max-w-md text-balance text-muted-foreground">
          No cards yet. What has to happen before the big day? Put each thing on a card, and move it
          along as it gets done.
        </p>
        <Button onClick={() => open({ type: 'task' })}>Add the first card</Button>
      </div>
    );
  }

  const shown = isMobile ? columns.filter(({ status }) => status === search.status) : columns;
  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid grid-cols-2 items-end gap-3 md:flex md:flex-wrap">
        <div className="max-md:col-span-2 md:contents">
          <SearchBox
            text={text}
            onText={setText}
            searched={search.q ?? ''}
            onSearch={(q) => onChange({ q })}
            placeholder="Any word on a card"
          />
        </div>
        <Choice
          label="Whose it is"
          value={search.side ?? ''}
          options={[{ value: '', label: 'Everyone’s' }, ...optionsOf(sideLabels)]}
          onChange={(side) => onChange({ side: side || undefined })}
        />
        <Choice
          label="Who does it"
          value={search.doer ?? ''}
          options={[{ value: '', label: 'Anyone' }, ...optionsOf(doerLabels)]}
          onChange={(doer) => onChange({ doer: doer || undefined })}
        />
        {isFiltered && <ClearFilters onClick={clear} />}
      </div>
      {isMobile && (
        <FilterButtons
          label="Column"
          value={search.status}
          options={columns.map(({ status, label, tasks }) => ({
            value: status,
            label,
            count: tasks.length,
          }))}
          onChange={(status) => onChange({ status })}
        />
      )}
      {isEmpty ? (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="text-muted-foreground">No cards match what you’re looking for.</p>
          <Button onClick={clear}>Show every card</Button>
        </div>
      ) : (
        <div className="-mx-1 grid min-w-0 gap-3 overflow-x-auto px-1 pb-2 md:auto-cols-[minmax(13rem,1fr)] md:grid-flow-col">
          {shown.map(({ status, label, tasks }) => (
            <Column
              key={status}
              status={status}
              label={label}
              count={tasks.length}
              isDragging={dragged !== null}
              isOver={over === status}
              onOver={setOver}
              onDrop={dropOn}
            >
              {tasks.map((task) => (
                <li key={task.id}>
                  <TaskCard
                    task={task}
                    money={moneyOn(task.id, money)}
                    move={move}
                    open={open}
                    isDragged={dragged === task.id}
                    onDrag={drag}
                  />
                </li>
              ))}
            </Column>
          ))}
        </div>
      )}
    </div>
  );
}

type ColumnProps = {
  status: TaskStatus;
  label: string;
  count: number;
  isDragging: boolean;
  isOver: boolean;
  onOver: (status: TaskStatus | null) => void;
  onDrop: (status: TaskStatus) => void;
  children: React.ReactNode;
};

function Column(props: ColumnProps) {
  const { status, label, count, isDragging, isOver, onOver, onDrop, children } = props;
  const Icon = statusIcons[status];
  const onDragOver = (event: DragEvent) => {
    if (!isDragging) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    onOver(status);
  };
  const onDragLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onOver(null);
  };
  return (
    <section
      aria-labelledby={`column-${status}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(status);
      }}
      className={cn(
        'grid min-w-0 content-start gap-2 rounded-2xl border border-transparent md:min-h-96 md:bg-muted/60 md:p-2',
        isOver && 'border-primary bg-secondary md:bg-secondary',
      )}
    >
      <h2
        id={`column-${status}`}
        className="flex items-center gap-2 px-1 font-semibold max-md:sr-only md:py-1.5"
      >
        <Icon aria-hidden className="size-4 shrink-0" />
        {label}
        <span className="ml-auto font-normal text-muted-foreground tabular-nums">{count}</span>
      </h2>
      {count > 0 ? (
        <ul className="grid gap-2">{children}</ul>
      ) : (
        <p className="rounded-xl border border-dashed px-3 py-6 text-center text-muted-foreground text-sm">
          {isDragging ? 'Drop it here' : 'Nothing here'}
        </p>
      )}
    </section>
  );
}
