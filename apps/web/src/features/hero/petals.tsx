const petals = [
  { left: '6%', size: 12, seconds: 11, start: 2 },
  { left: '18%', size: 9, seconds: 14, start: 9 },
  { left: '31%', size: 13, seconds: 10, start: 5 },
  { left: '44%', size: 10, seconds: 15, start: 1 },
  { left: '57%', size: 12, seconds: 12, start: 7 },
  { left: '68%', size: 9, seconds: 13, start: 3 },
  { left: '79%', size: 14, seconds: 10, start: 8 },
  { left: '90%', size: 10, seconds: 16, start: 12 },
  { left: '38%', size: 8, seconds: 18, start: 14 },
];

export const Petals = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 z-10 motion-reduce:hidden"
  >
    {petals.map(({ left, size, seconds, start }) => (
      <span
        key={left}
        className="absolute top-0 animate-petal rounded-[70%_0] bg-petal opacity-0"
        style={{
          left,
          width: size,
          height: size * 0.75,
          animationDuration: `${seconds}s`,
          animationDelay: `-${start}s`,
        }}
      />
    ))}
  </div>
);
