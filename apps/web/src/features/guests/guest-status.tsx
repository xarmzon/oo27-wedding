import { type SignupStatus, signupStatuses } from '@oo27/core/enums';
import { Badge } from '@oo27/ui/components/badge';

export const statusLabels: Record<SignupStatus, string> = {
  interested: 'Interested',
  invited: 'Invited',
  confirmed: 'Confirmed',
  declined: 'Declined',
};

const variants = {
  interested: 'outline',
  invited: 'secondary',
  confirmed: 'default',
  declined: 'destructive',
} as const;

export const StatusBadge = ({ status }: { status: SignupStatus }) => (
  <Badge variant={variants[status]}>{statusLabels[status]}</Badge>
);

export const DuplicateBadge = () => (
  <Badge className="border-champagne bg-champagne/20 text-amber-900">Duplicate?</Badge>
);

export const statusOptions = signupStatuses.map((status) => ({
  value: status,
  label: statusLabels[status],
}));
