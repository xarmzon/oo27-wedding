import { useEffect, useRef, useState } from 'react';

/** A row the guest swipes through, and whether it is at either end. */
export function useStrip() {
  const strip = useRef<HTMLUListElement>(null);
  const [place, setPlace] = useState({ atStart: true, atEnd: false });

  const look = () => {
    const list = strip.current;
    if (!list) return;
    const left = list.scrollWidth - list.clientWidth - list.scrollLeft;
    setPlace({ atStart: list.scrollLeft < 8, atEnd: left < 8 });
  };
  useEffect(() => {
    if (!strip.current) return;
    const sizes = new ResizeObserver(look);
    sizes.observe(strip.current);
    return () => sizes.disconnect();
  }, []);

  return { strip, look, ...place, allInView: place.atStart && place.atEnd };
}
