import { Button } from '@oo27/ui/components/button';
import { XIcon } from 'lucide-react';

export function ClearFilters({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" onClick={onClick}>
      <XIcon />
      Clear filters
    </Button>
  );
}
