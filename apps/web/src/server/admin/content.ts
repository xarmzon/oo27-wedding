import { env } from 'cloudflare:workers';
import {
  itemSchema,
  quoteFormSchema,
  reorderItemsSchema,
  saveItemSchema,
  saveMemorySchema,
  savePhotoSchema,
  saveTabSchema,
  setVisibleSchema,
  showSectionSchema,
} from '@oo27/core/content';
import { createDb } from '@oo27/db';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/content.ts';

const tooFew = () => new Error('The quiz would have too few questions');

export const listContent = createServerFn()
  .middleware([requireAdmin])
  .handler(() => service.listContent(createDb(env.DB)));

export const saveItem = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveItemSchema)
  .handler(async ({ data, context }) => {
    if (!(await service.saveItem(createDb(env.DB), context.adminEmail, data))) throw notFound();
  });

export const reorderItems = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(reorderItemsSchema)
  .handler(({ data, context }) =>
    service.reorderItems(createDb(env.DB), context.adminEmail, data.kind, data.ids),
  );

export const setVisible = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(setVisibleSchema)
  .handler(async ({ data, context }) => {
    if (!(await service.setVisible(createDb(env.DB), context.adminEmail, data))) throw tooFew();
  });

export const removeItem = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(itemSchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.removeItem(db, context.adminEmail, data.kind, data.id))) throw tooFew();
  });

export const restoreItem = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(itemSchema)
  .handler(({ data, context }) =>
    service.restoreItem(createDb(env.DB), context.adminEmail, data.kind, data.id),
  );

export const saveMemory = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveMemorySchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.saveMemory(db, context.adminEmail, data.id, data.form))) throw notFound();
  });

export const savePhoto = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(savePhotoSchema)
  .handler(async ({ data, context }) => {
    if (!(await service.savePhoto(createDb(env.DB), context.adminEmail, data))) throw notFound();
  });

export const saveTab = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(saveTabSchema)
  .handler(async ({ data, context }) => {
    const db = createDb(env.DB);
    if (!(await service.saveTab(db, context.adminEmail, data.id, data.form))) throw notFound();
  });

export const saveQuote = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(quoteFormSchema)
  .handler(({ data, context }) =>
    service.saveQuote(createDb(env.DB), context.adminEmail, data.quote),
  );

export const showSection = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(showSectionSchema)
  .handler(({ data, context }) =>
    service.showSection(createDb(env.DB), context.adminEmail, data.block, data.visible),
  );
