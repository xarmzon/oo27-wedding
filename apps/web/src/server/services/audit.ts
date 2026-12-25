import { type Db, schema } from '@oo27/db';

type Entry = {
  actor: string;
  action:
    | 'update'
    | 'status'
    | 'delete'
    | 'restore'
    | 'merge'
    | 'create'
    | 'payment'
    | 'payment_update'
    | 'payment_delete'
    | 'payment_restore'
    | 'reorder'
    | 'hide'
    | 'show'
    | 'reveal'
    | 'reset_votes'
    | 'export'
    | 'purge'
    | 'anonymise';
  entity: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
};

/** Put this in the same batch as the change it records, so neither can happen alone. */
export const audit = (db: Db, { actor, ...entry }: Entry) =>
  db.insert(schema.auditLog).values({ actorEmail: actor, ...entry });
