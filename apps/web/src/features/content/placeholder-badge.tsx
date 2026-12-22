import { hasPlaceholder } from '@oo27/core/content';
import { Badge } from '@oo27/ui/components/badge';

export const PlaceholderBadge = ({ row }: { row: object }) =>
  hasPlaceholder(row) && (
    <Badge variant="secondary" title="Replace the text in [brackets]">
      Placeholder
    </Badge>
  );
