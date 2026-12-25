import {
  categoryLabels,
  EXPENSES_PER_PAGE,
  type ExpenseShow,
  expenseShows,
  type expenseSorts,
  expensesCsv,
  filterExpenses,
  type MoneySearch,
  optionsOf,
  sideLabels,
  totalsOf,
} from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import { toIsoDay } from '@oo27/core/time';
import { Button } from '@oo27/ui/components/button';
import { DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { Choice } from '../admin/choice.tsx';
import { ClearFilters } from '../admin/clear-filters.tsx';
import { downloadFile } from '../admin/download-file.ts';
import { FilterButtons } from '../admin/filter-buttons.tsx';
import { Pages } from '../admin/pages.tsx';
import { SearchBox } from '../admin/search-box.tsx';
import { ExpenseCards, ExpenseTable } from './expense-list.tsx';
import type { OpenDialog } from './money-dialogs.tsx';
import { NothingYet } from './nothing-yet.tsx';
import type { Money } from './queries.ts';

type Search = Omit<MoneySearch, 'tab'>;
type Props = {
  money: Money;
  search: Search;
  onChange: (change: Partial<Search>) => void;
  open: OpenDialog;
  isMobile: boolean;
};

const showLabels: Record<ExpenseShow, string> = {
  'to-pay': 'To pay',
  overdue: 'Overdue',
  paid: 'Paid',
  'to-buy': 'Not bought yet',
};

const sortLabels: Record<(typeof expenseSorts)[number], string> = {
  newest: 'Newest first',
  due: 'Due first',
  cost: 'Highest price',
  owed: 'Most left to pay',
  name: 'Name, A to Z',
};

export function ExpensesTab({ money, search, onChange, open, isMobile }: Props) {
  const [text, setText] = useState(search.q ?? '');
  const { rows, counts, all } = filterExpenses(money.expenses, search, toIsoDay(new Date()));
  const last = Math.max(1, Math.ceil(rows.length / EXPENSES_PER_PAGE));
  const page = Math.min(search.page, last);
  const shown = rows.slice((page - 1) * EXPENSES_PER_PAGE, page * EXPENSES_PER_PAGE);
  const totals = totalsOf(rows);
  const filtered = Boolean(search.q || search.side || search.category || search.show);
  const clear = () => {
    setText('');
    onChange({ q: undefined, side: undefined, category: undefined, show: undefined });
  };

  if (money.expenses.length === 0) return <NothingYet open={open} />;

  return (
    <div className="grid gap-4">
      <div className="grid items-end gap-3 min-[360px]:grid-cols-2 md:flex md:flex-wrap">
        <SearchBox
          text={text}
          onText={setText}
          searched={search.q ?? ''}
          onSearch={(q) => onChange({ q })}
          placeholder="Name or vendor"
        />
        <Choice
          label="Whose it is"
          value={search.side ?? ''}
          options={[{ value: '', label: 'Everyone’s' }, ...optionsOf(sideLabels)]}
          onChange={(side) => onChange({ side: side || undefined })}
        />
        <Choice
          label="Category"
          value={search.category ?? ''}
          options={[{ value: '', label: 'Every category' }, ...optionsOf(categoryLabels)]}
          onChange={(category) => onChange({ category: category || undefined })}
        />
        <Choice
          label="Sort by"
          value={search.sort}
          options={optionsOf(sortLabels)}
          onChange={(sort) => onChange({ sort })}
        />
        {filtered && <ClearFilters onClick={clear} />}
      </div>
      <FilterButtons
        label="Show"
        value={search.show ?? 'all'}
        options={[
          { value: 'all' as const, label: 'All', count: all },
          ...expenseShows.map((value) => ({
            value,
            label: showLabels[value],
            count: counts[value],
          })),
        ]}
        onChange={(show) => onChange({ show: show === 'all' ? undefined : show })}
      />
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto" aria-live="polite">
          <strong>{rows.length}</strong> {rows.length === 1 ? 'expense' : 'expenses'} ·{' '}
          <strong>{formatNaira(totals.paidKobo)}</strong> paid of {formatNaira(totals.plannedKobo)}
        </p>
        {rows.length > 0 && (
          <Button
            variant="outline"
            onClick={() => downloadFile('expenses', Promise.resolve(expensesCsv(rows)))}
          >
            <DownloadIcon />
            Export
          </Button>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="grid justify-items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <p className="text-muted-foreground">No expenses match what you’re looking for.</p>
          <Button onClick={clear}>Show every expense</Button>
        </div>
      ) : isMobile ? (
        <ExpenseCards expenses={shown} open={open} />
      ) : (
        <ExpenseTable expenses={shown} open={open} />
      )}
      <Pages page={page} last={last} go={(next) => onChange({ page: next })} />
    </div>
  );
}
