import { formatDay } from '@oo27/core/time';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@oo27/ui/components/chart';
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';
import type { Dashboard } from './queries.ts';

const Empty = ({ children }: { children: string }) => (
  <p className="py-12 text-center text-muted-foreground">{children}</p>
);

const dayMonth = (day: string) => formatDay(day).replace(/ \d{4}$/, '');

const signupsConfig = {
  signups: { label: 'Sign-ups', color: 'var(--chart-2)' },
} satisfies ChartConfig;

export function SignupsChart({ days }: { days: Dashboard['perDay'] }) {
  const total = days.reduce((all, day) => all + day.signups, 0);
  const busiest = days.reduce((best, day) => (day.signups > best.signups ? day : best));
  const summary =
    total === 0
      ? 'none yet'
      : `${total} in the last 60 days, most on ${dayMonth(busiest.day)} with ${busiest.signups}`;
  return (
    <ChartContainer
      config={signupsConfig}
      role="group"
      aria-label={`Sign-ups a day: ${summary}`}
      className="aspect-auto h-52 w-full"
    >
      <BarChart data={days} margin={{ left: 0, right: 0, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="day"
          tickFormatter={dayMonth}
          tickLine={false}
          axisLine={false}
          minTickGap={40}
        />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={24} />
        <ChartTooltip
          content={<ChartTooltipContent labelFormatter={(day) => dayMonth(String(day))} />}
        />
        <Bar
          dataKey="signups"
          fill="var(--color-signups)"
          radius={[4, 4, 0, 0]}
          maxBarSize={24}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );
}

const ROW = 40;

const citiesConfig = {
  people: { label: 'People', color: 'var(--chart-2)' },
} satisfies ChartConfig;

export function CitiesChart({ cities }: { cities: Dashboard['cities'] }) {
  if (cities.length === 0) return <Empty>Nobody has signed up yet.</Empty>;
  return (
    <ChartContainer
      config={citiesConfig}
      role="img"
      aria-label={`People by city: ${cities.map(({ city, people }) => `${city} ${people}`).join(', ')}`}
      className="aspect-auto w-full"
      style={{ height: cities.length * ROW }}
    >
      <BarChart accessibilityLayer={false} data={cities} layout="vertical" margin={{ right: 36 }}>
        <XAxis type="number" hide />
        <YAxis
          type="category"
          dataKey="city"
          width={84}
          tickLine={false}
          axisLine={false}
          interval={0}
        />
        <Bar
          dataKey="people"
          fill="var(--color-people)"
          radius={[0, 4, 4, 0]}
          barSize={20}
          isAnimationActive={false}
        >
          <LabelList dataKey="people" position="right" className="fill-foreground" />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

/** An order moves through these in turn, so the colour gets darker as it does. */
const asoConfig = {
  reserved: { label: 'Reserved', color: 'var(--chart-4)' },
  paid: { label: 'Paid', color: 'var(--chart-3)' },
  ready: { label: 'Ready', color: 'var(--chart-2)' },
  collected: { label: 'Collected', color: 'var(--chart-1)' },
} satisfies ChartConfig;
const stages = Object.keys(asoConfig) as (keyof typeof asoConfig)[];

type Package = Dashboard['aso']['packages'][number];

const inWords = (item: Package) =>
  `${item.name}: ${stages.map((stage) => `${item[stage]} ${asoConfig[stage].label.toLowerCase()}`).join(', ')}`;

export function AsoChart({ packages }: { packages: Package[] }) {
  const isEmpty = packages.every((item) => stages.every((stage) => item[stage] === 0));
  if (isEmpty) return <Empty>Nobody has ordered yet.</Empty>;
  return (
    <ChartContainer
      config={asoConfig}
      role="group"
      aria-label={`Aso-ebi units. ${packages.map(inWords).join('. ')}`}
      className="aspect-auto w-full"
      style={{ height: packages.length * 56 + 72 }}
    >
      <BarChart data={packages} layout="vertical" margin={{ right: 8 }}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey="name"
          width={104}
          tickLine={false}
          axisLine={false}
          interval={0}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend
          itemSorter={null}
          content={<ChartLegendContent className="flex-wrap gap-y-1" />}
        />
        {stages.map((stage) => (
          <Bar
            key={stage}
            dataKey={stage}
            stackId="units"
            fill={`var(--color-${stage})`}
            stroke="var(--card)"
            strokeWidth={2}
            barSize={24}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ChartContainer>
  );
}
