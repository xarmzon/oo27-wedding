import type { ReserveForm } from '@oo27/core/public-api';
import { keptList } from '../site/kept.ts';

/** The package's name as it was, because it can leave the site later. */
export type Order = { id: string; form: ReserveForm; packageName: string; totalKobo: number };

/** Everything ordered in this browser. */
export const { keep: keepOrder, useAll: useOrders } = keptList<Order>(
  'oo27-aso-ebi',
  ({ form, packageName, totalKobo }) =>
    typeof form?.name === 'string' &&
    typeof packageName === 'string' &&
    Number.isSafeInteger(totalKobo),
);
