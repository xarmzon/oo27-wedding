import type { JoinForm } from '@oo27/core/public-api';
import { keptList } from '../site/kept.ts';

export type Answer = { id: string; form: JoinForm };

/** Everyone signed up in this browser. splash-script.tsx looks for this key too. */
export const { keep: keepAnswer, useAll: useAnswers } = keptList<Answer>(
  'oo27-guests',
  ({ form }) => typeof form?.name === 'string',
);
