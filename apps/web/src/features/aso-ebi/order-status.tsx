import type { OrderStatus } from '@oo27/core/enums';
import { Badge } from '@oo27/ui/components/badge';

export const statusLabels: Record<OrderStatus, string> = {
  reserved: 'Reserved',
  paid: 'Paid',
  ready: 'Ready',
  collected: 'Collected',
  cancelled: 'Cancelled',
};

const variants = {
  reserved: 'outline',
  paid: 'secondary',
  ready: 'secondary',
  collected: 'default',
  cancelled: 'destructive',
} as const;

export const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <Badge variant={variants[status]}>{statusLabels[status]}</Badge>
);
