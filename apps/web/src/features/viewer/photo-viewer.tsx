import { type ComponentType, useEffect, useState } from 'react';

type ViewerProps = { from: HTMLElement; onClose: () => void };

/** One for the whole page. Its code loads with the first photo that a guest opens. */
export function PhotoViewer() {
  const [open, setOpen] = useState<{ Viewer: ComponentType<ViewerProps>; from: HTMLElement }>();
  useEffect(() => {
    const look = ({ target }: MouseEvent) => {
      const from = (target as Element).closest<HTMLElement>('[data-zoom]');
      if (from)
        import('./viewer.tsx').then(
          ({ Viewer }) => setOpen({ Viewer, from }),
          () => {},
        );
    };
    addEventListener('click', look);
    return () => removeEventListener('click', look);
  }, []);
  return open && <open.Viewer from={open.from} onClose={() => setOpen(undefined)} />;
}
