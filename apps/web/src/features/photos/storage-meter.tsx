import { Meter } from '@oo27/ui/components/meter';
import { useQuery } from '@tanstack/react-query';
import { storageOptions } from './queries.ts';

const size = (bytes: number) =>
  bytes >= 1_000_000_000
    ? `${(bytes / 1_000_000_000).toFixed(1).replace('.0', '')} GB`
    : `${Math.ceil(bytes / 1_000_000)} MB`;

type Props = { share?: 'couple' | 'guest'; label?: string };

export function StorageMeter({ share = 'couple', label = 'Photo space' }: Props) {
  const { data } = useQuery(storageOptions());
  if (!data) return <div className="h-7" />;
  const { used, limit } = data[share];
  const percent = Math.min(100, (used / limit) * 100);
  return (
    <Meter
      label={label}
      text={`${size(used)} of ${size(limit)} used${percent >= 90 ? ', almost full' : ''}`}
      value={percent}
      barClassName={percent >= 90 ? 'bg-destructive' : percent >= 70 ? 'bg-amber-500' : undefined}
    />
  );
}
