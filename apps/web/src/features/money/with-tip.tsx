import { InfoTip } from '@oo27/ui/components/info-tip';
import type { ReactNode } from 'react';

type Props = {
  /** The field's label. */
  about: string;
  tip: string;
  /** For a switch, which has its own control at the end of the line. */
  isInline?: boolean;
  children: ReactNode;
};

/**
 * A field with a tip at the end of its label. It wraps the field from outside, because the shared
 * form fields are part of what every guest downloads.
 */
export function WithTip({ about, tip, isInline, children }: Props) {
  const button = <InfoTip label={`About “${about}”`}>{tip}</InfoTip>;
  if (isInline) {
    return (
      <div className="flex items-center gap-1">
        <div className="min-w-0 flex-1">{children}</div>
        <div className="-mr-3">{button}</div>
      </div>
    );
  }
  return (
    <div className="relative">
      {children}
      <div className="absolute top-0 -right-3 flex h-5 items-center">{button}</div>
    </div>
  );
}
