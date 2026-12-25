import type { byMonth } from '@oo27/core/expenses';
import { formatNaira } from '@oo27/core/money';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@oo27/ui/components/chart';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

const config = {
  paidKobo: { label: 'Paid', color: 'var(--chart-1)' },
  dueKobo: { label: 'Still to pay', color: 'var(--chart-3)' },
} satisfies ChartConfig;

const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit' });
const nameOf = (month: string) => monthName.format(new Date(`${month}-15T12:00:00Z`));

const compact = new Intl.NumberFormat('en-NG', { notation: 'compact', maximumFractionDigits: 2 });

export function MonthsChart({ months }: { months: ReturnType<typeof byMonth> }) {
  const words = months
    .filter(({ paidKobo, dueKobo }) => paidKobo + dueKobo > 0)
    .map(
      ({ month, paidKobo, dueKobo }) =>
        `${nameOf(month)}: ${formatNaira(paidKobo)} paid, ${formatNaira(dueKobo)} still to pay`,
    );
  return (
    <ChartContainer
      config={config}
      role="group"
      aria-label={`Money by month. ${words.join('. ')}`}
      className="aspect-auto h-64 w-full"
    >
      <BarChart data={months} margin={{ left: 0, right: 0, top: 8 }} barGap={2}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickFormatter={nameOf}
          tickLine={false}
          axisLine={false}
          minTickGap={16}
        />
        <YAxis
          tickFormatter={(kobo) => `₦${compact.format(Number(kobo) / 100)}`}
          tickLine={false}
          axisLine={false}
          width={60}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(month) => nameOf(String(month))}
              formatter={(value, key) => (
                <span className="flex w-full justify-between gap-4">
                  {config[key as keyof typeof config].label}
                  <span className="font-medium tabular-nums">{formatNaira(Number(value))}</span>
                </span>
              )}
            />
          }
        />
        <ChartLegend itemSorter={null} content={<ChartLegendContent />} />
        {(Object.keys(config) as (keyof typeof config)[]).map((key) => (
          <Bar
            key={key}
            dataKey={key}
            fill={`var(--color-${key})`}
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
