import type { Task } from '@oo27/core/board';
import {
  type Calculation,
  calculate,
  calculationFormSchema,
  MOST_LINES,
  type CalculationForm as Values,
} from '@oo27/core/calculations';
import { formatNaira } from '@oo27/core/money';
import { formatNumberInput, parseNumber } from '@oo27/core/numbers';
import { Button } from '@oo27/ui/components/button';
import { useAppForm } from '@oo27/ui/hooks/use-app-form';
import { PlusIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { DrawerForm } from '../admin/drawer-form.tsx';
import { BudgetsLeft } from '../money/budgets-left.tsx';
import { type Money, useMoneyMutations } from '../money/queries.ts';
import { WhoseFields } from '../money/whose-fields.tsx';
import { WithTip } from '../money/with-tip.tsx';
import { adjustText, eachText, signedNaira } from './words.ts';

const newLine = { id: '', name: '', qty: '1', perGuest: false, unitPrice: '' };
const empty: Values = {
  name: '',
  side: 'wedding',
  category: '',
  guests: '',
  lines: [newLine],
  adjust: 'none',
  percent: '',
  note: '',
};

const toForm = ({ guests, lines, adjustBps, ...calculation }: Calculation): Values => ({
  name: calculation.name,
  side: calculation.side,
  category: calculation.category ?? '',
  guests: guests === null ? '' : formatNumberInput(String(guests)),
  lines: lines.map(({ unitPriceKobo, qty, ...line }) => ({
    ...line,
    qty: formatNumberInput(String(qty)),
    unitPrice: formatNumberInput(String(unitPriceKobo / 100), 2),
  })),
  adjust: adjustBps === 0 ? 'none' : adjustBps > 0 ? 'extra' : 'discount',
  percent: adjustBps === 0 ? '' : String(Math.abs(adjustBps) / 100),
  note: calculation.note ?? '',
});

/** A copy starts with new items, so the ones already in the expenses stay with the first one. */
const toCopy = (calculation: Calculation): Values => {
  const form = toForm(calculation);
  return {
    ...form,
    name: `${form.name.slice(0, 69)} (option 2)`,
    lines: form.lines.map((line) => ({ ...line, id: '' })),
  };
};

/** What the boxes say so far. An empty one counts as nothing. */
const typed = ({ guests, lines, adjust, percent }: Values) => ({
  guests: parseNumber(guests),
  lines: lines.map(({ qty, unitPrice, ...line }) => ({
    ...line,
    qty: parseNumber(qty) ?? 0,
    unitPriceKobo: Math.round((parseNumber(unitPrice) ?? 0) * 100),
  })),
  adjustBps: Math.round(
    { none: 0, extra: 100, discount: -100 }[adjust] * (parseNumber(percent) ?? 0),
  ),
});

type Props = {
  calculation?: Calculation;
  /** The card a new calculation is added from. */
  task?: Task;
  isCopy?: boolean;
  money: Money;
  close: () => void;
  /** Shows a copy beside the first one after it is saved. */
  compare?: (ids: [string, string]) => void;
};

export function CalculationForm(props: Props) {
  const { calculation, task, isCopy = false, money, close, compare } = props;
  const { saveCalculation } = useMoneyMutations();
  const [opened] = useState(() => {
    if (!calculation) return task ? { ...empty, name: task.title, side: task.side } : empty;
    return isCopy ? toCopy(calculation) : toForm(calculation);
  });
  const id = isCopy ? undefined : calculation?.id;
  const form = useAppForm({
    defaultValues: opened,
    validators: { onChange: calculationFormSchema },
    onSubmit: async ({ value }) => {
      const saved = await saveCalculation.mutateAsync({ id, taskId: task?.id, form: value });
      if (isCopy && calculation && compare) compare([calculation.id, saved]);
      else close();
    },
  });
  const draft = task
    ? `calculation-on:${task.id}`
    : isCopy
      ? `calculation-copy:${calculation?.id}`
      : `calculation:${id ?? 'new'}`;

  return (
    <form.AppForm>
      <DrawerForm
        draft={draft}
        title={isCopy ? 'Copy to compare' : id ? 'Edit calculation' : 'Add calculation'}
        description={
          isCopy
            ? 'Change what is different. You see both side by side after you save.'
            : task && `It goes on the card “${task.title}”.`
        }
      >
        <form.AppField name="name">
          {(field) => <field.TextField label="What are you working out?" required />}
        </form.AppField>
        <WhoseFields form={form} fields={{ side: 'side', category: 'category' }} money={money} />
        <form.AppField name="lines" mode="array">
          {(list) => (
            <div className="grid gap-4">
              {list.state.value.map((_, i) => (
                <fieldset key={i} className="grid gap-4 rounded-xl border p-3">
                  <legend className="sr-only">Item {i + 1}</legend>
                  <div className="flex min-h-11 items-center justify-between">
                    <p aria-hidden className="font-semibold">
                      Item {i + 1}
                    </p>
                    {list.state.value.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove item ${i + 1}`}
                        onClick={() => list.removeValue(i)}
                      >
                        <XIcon />
                      </Button>
                    )}
                  </div>
                  <form.AppField name={`lines[${i}].name`}>
                    {(field) => <field.TextField label="What is it?" required />}
                  </form.AppField>
                  <div className="grid grid-cols-[2fr_3fr] items-start gap-3">
                    <form.AppField name={`lines[${i}].qty`}>
                      {(field) => <field.NumberField label="Quantity" required />}
                    </form.AppField>
                    <form.AppField name={`lines[${i}].unitPrice`}>
                      {(field) => <field.MoneyField label="Price each" required />}
                    </form.AppField>
                  </div>
                  <WithTip
                    about="For each guest"
                    tip="Multiplies the quantity by the number of guests. For 2 drinks each, turn it on and put 2 in Quantity."
                    isInline
                  >
                    <form.AppField name={`lines[${i}].perGuest`}>
                      {(field) => <field.SwitchField label="For each guest" />}
                    </form.AppField>
                  </WithTip>
                  <form.Subscribe selector={({ values }) => values}>
                    {(values) => <LineTotal values={values} index={i} coming={money.coming} />}
                  </form.Subscribe>
                </fieldset>
              ))}
              {list.state.value.length < MOST_LINES && (
                <Button variant="outline" className="w-fit" onClick={() => list.pushValue(newLine)}>
                  <PlusIcon />
                  Add item
                </Button>
              )}
            </div>
          )}
        </form.AppField>
        <form.Subscribe
          selector={({ values }) =>
            values.guests !== '' || values.lines.some(({ perGuest }) => perGuest)
          }
        >
          {(isByGuest) =>
            isByGuest && (
              <form.AppField name="guests">
                {(field) => (
                  <field.NumberField
                    label="Number of guests"
                    description={`Leave it empty to follow the sign-ups: ${money.coming.toLocaleString('en-GB')} so far.`}
                  />
                )}
              </form.AppField>
            )
          }
        </form.Subscribe>
        <WithTip
          about="Extra or discount"
          tip="Extra is for tax, a service charge or something set aside just in case. Discount is what the vendor takes off."
        >
          <form.AppField
            name="adjust"
            listeners={{
              onChange: ({ value }) => {
                if (value === 'none') form.setFieldValue('percent', '');
              },
            }}
          >
            {(field) => (
              <field.ChipsField
                label="Extra or discount"
                options={['none', 'extra', 'discount']}
                className="capitalize"
              />
            )}
          </form.AppField>
        </WithTip>
        <form.Subscribe selector={({ values }) => values.adjust !== 'none'}>
          {(hasPercent) =>
            hasPercent && (
              <form.AppField name="percent">
                {(field) => <field.NumberField label="How many percent?" required decimals={2} />}
              </form.AppField>
            )
          }
        </form.Subscribe>
        <form.AppField name="note">{(field) => <field.TextareaField label="Note" />}</form.AppField>
        <form.Subscribe selector={({ values }) => values}>
          {(values) => <Total values={values} money={money} isAdded={isAdded(money, id)} />}
        </form.Subscribe>
      </DrawerForm>
    </form.AppForm>
  );
}

const isAdded = ({ expenses }: Money, id?: string) =>
  id !== undefined && expenses.some(({ calculationId }) => calculationId === id);

function LineTotal({ values, index, coming }: { values: Values; index: number; coming: number }) {
  const line = calculate(typed(values), coming).lines[index];
  if (!line || line.unitPriceKobo === 0 || !Number.isSafeInteger(line.totalKobo)) return null;
  return (
    <p className="flex flex-wrap justify-between gap-x-4 text-sm">
      <span className="text-muted-foreground">
        {line.totalQty.toLocaleString('en-GB')} × {formatNaira(line.unitPriceKobo)}
      </span>
      <span className="font-semibold tabular-nums">{formatNaira(line.totalKobo)}</span>
    </p>
  );
}

/** Stays in view while the items scroll by. */
function Total({ values, money, isAdded }: { values: Values; money: Money; isAdded: boolean }) {
  const known = typed(values);
  const sum = calculate(known, money.coming);
  if (!Number.isSafeInteger(sum.totalKobo)) return null;
  const each = eachText(sum, known);
  return (
    <div
      role="status"
      className="sticky -bottom-4 z-10 -mx-4 -mb-4 grid gap-0.5 border-t bg-popover px-4 py-3 text-sm"
    >
      {known.adjustBps !== 0 && (
        <p className="flex justify-between gap-4 text-muted-foreground">
          {adjustText(known.adjustBps)}
          <span className="tabular-nums">{signedNaira(sum.adjustKobo)}</span>
        </p>
      )}
      <p className="flex justify-between gap-4 font-semibold text-base">
        Total <span className="tabular-nums">{formatNaira(sum.totalKobo)}</span>
      </p>
      {each && <p className="text-muted-foreground">{each}</p>}
      {!isAdded && sum.totalKobo > 0 && (
        <BudgetsLeft
          money={money}
          plan={{
            side: values.side,
            category: (values.side === 'wedding' && values.category) || null,
            totalKobo: sum.totalKobo,
          }}
        />
      )}
    </div>
  );
}
