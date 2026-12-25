export function Swatches({ colours }: { colours: string[] }) {
  return (
    <span className="flex -space-x-3" aria-hidden>
      {colours.map((colour, i) => (
        <span
          key={i}
          className="size-10 rounded-full border-2 border-card shadow-sm"
          style={{ backgroundColor: colour }}
        />
      ))}
    </span>
  );
}
