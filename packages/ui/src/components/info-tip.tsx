import { Popover } from '@base-ui/react/popover';
import { InfoIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './button.tsx';

/** A popover, not a tooltip: phones have no hover, so it also opens with a tap. */
export function InfoTip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={100}
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            className="-my-3 text-muted-foreground"
          />
        }
      >
        <InfoIcon />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" collisionPadding={12} className="isolate z-50">
          <Popover.Popup
            data-slot="info-tip"
            aria-label={label}
            className="max-w-64 origin-(--transform-origin) rounded-lg bg-foreground px-3 py-2 text-background text-sm outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0"
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
