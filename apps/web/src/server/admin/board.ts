import { env } from 'cloudflare:workers';
import {
  moveTaskSchema,
  noteIdSchema,
  pinNoteSchema,
  saveNoteSchema,
  saveTaskSchema,
  taskIdSchema,
  tickStepSchema,
} from '@oo27/core/board';
import { createDb } from '@oo27/db';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as board from '../services/board.ts';

async function orNotFound(done: Promise<boolean>) {
  if (!(await done)) throw notFound();
}

export const getBoard = createServerFn()
  .middleware([requireAdmin])
  .handler(() => board.getBoard(createDb(env.DB)));

export const saveTask = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveTaskSchema)
  .handler(({ data, context }) =>
    orNotFound(
      board.saveTask(createDb(env.DB), context.adminEmail, data.id, data.form, data.noteId),
    ),
  );

export const moveTask = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(moveTaskSchema)
  .handler(({ data, context }) =>
    orNotFound(
      board.moveTask(createDb(env.DB), context.adminEmail, data.id, data.status, data.waitingFor),
    ),
  );

export const tickStep = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(tickStepSchema)
  .handler(({ data, context }) =>
    orNotFound(
      board.tickStep(createDb(env.DB), context.adminEmail, data.id, data.stepId, data.done),
    ),
  );

export const removeTask = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(taskIdSchema)
  .handler(({ data, context }) => board.removeTask(createDb(env.DB), context.adminEmail, data));

export const restoreTask = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(taskIdSchema)
  .handler(({ data, context }) => board.restoreTask(createDb(env.DB), context.adminEmail, data));

export const saveNote = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveNoteSchema)
  .handler(({ data, context }) =>
    orNotFound(board.saveNote(createDb(env.DB), context.adminEmail, data.id, data.form)),
  );

export const pinNote = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(pinNoteSchema)
  .handler(({ data, context }) =>
    orNotFound(board.pinNote(createDb(env.DB), context.adminEmail, data.id, data.pinned)),
  );

export const removeNote = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(noteIdSchema)
  .handler(({ data, context }) => board.removeNote(createDb(env.DB), context.adminEmail, data));

export const restoreNote = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(noteIdSchema)
  .handler(({ data, context }) => board.restoreNote(createDb(env.DB), context.adminEmail, data));
