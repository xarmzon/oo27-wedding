import { monthGrid } from '@oo27/core/calendar';

const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

/** The date is written above it, so screen readers skip the grid. */
export function Month({ isoDay, title }: { isoDay: string; title: string }) {
  const weddingDay = Number(isoDay.slice(8));
  return (
    <div
      aria-hidden="true"
      className="mx-auto mt-6.5 w-full max-w-130 rounded-3xl border border-white/20 bg-white/10 px-3.5 pt-4.5 pb-3.5 backdrop-blur-md"
    >
      <p className="mb-2.5 font-semibold text-[15px] text-champagne">{title}</p>
      <div className="grid grid-cols-7 [&>:nth-child(7n+1)]:text-champagne">
        {weekdays.map((weekday) => (
          <span key={weekday} className="mb-1 py-1.5 font-semibold text-[13px] text-onion-50">
            {weekday}
          </span>
        ))}
        {monthGrid(isoDay).map((day, square) => (
          <span key={square} className="relative grid h-10 place-items-center tabular-nums md:h-13">
            {day === weddingDay && (
              <svg
                viewBox="0 0 24 22"
                className="absolute top-1/2 left-1/2 -mt-[23px] -ml-6 h-[46px] w-12 fill-onion/30 stroke-[1.2] stroke-champagne motion-safe:animate-heartbeat md:-mt-[29px] md:-ml-7.5 md:h-[58px] md:w-15"
              >
                <title>Our day</title>
                <path d="M12 20.5s-8.5-5.3-8.5-11.2A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 2.7c0 5.9-8.5 11.2-8.5 11.2z" />
              </svg>
            )}
            <span className={day === weddingDay ? 'relative font-bold text-white' : 'relative'}>
              {day}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
