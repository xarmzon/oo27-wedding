import type { VisibleKind } from '@oo27/core/content';
import { Button } from '@oo27/ui/components/button';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useSetVisible } from './queries.ts';

type Props = {
  kind: VisibleKind;
  row: { id: string; visible: boolean };
  name: string;
  /** Why it can't be hidden now. */
  mustStay?: string | null;
};

export function VisibleButton({ kind, row: { id, visible }, name, mustStay }: Props) {
  const setVisible = useSetVisible();
  const label = visible ? 'Hide from the site' : 'Show on the site';
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`${label}: ${name}`}
      title={label}
      onClick={() => {
        if (visible && mustStay) toast.error(mustStay);
        else setVisible.mutate({ kind, id, visible: !visible });
      }}
    >
      {visible ? <EyeIcon /> : <EyeOffIcon />}
    </Button>
  );
}
