const COPIES = 6;

/** Decoration: every word in it is written somewhere else on the page. */
export function Marquee({ words }: { words: string[] }) {
  const line = words.map((word) => `${word} ✦ `).join('');
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden whitespace-nowrap bg-onion py-3 font-bold text-plum text-sm tracking-[0.06em] md:py-4 md:text-lg"
    >
      <div className="flex w-max motion-safe:animate-marquee">
        {Array.from({ length: COPIES }, (_, copy) => (
          <span key={copy} className="whitespace-pre pr-1">
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}
