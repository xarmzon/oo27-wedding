import { env } from 'cloudflare:workers';
import { photoPurposes } from '@oo27/core/photos';
import { createDb } from '@oo27/db';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireAdmin } from '../auth/require-admin.ts';
import * as service from '../services/photos.ts';

const uploadSchema = z.object({ purpose: z.enum(photoPurposes), file: z.instanceof(File) });

export const uploadPhoto = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator((form: FormData) =>
    uploadSchema.parse({ purpose: form.get('purpose'), file: form.get('file') }),
  )
  .handler(async ({ data }) =>
    service.storeCouplePhoto(
      createDb(env.DB),
      env.MEDIA,
      env.STORAGE_PLAN,
      data.purpose,
      new Uint8Array(await data.file.arrayBuffer()),
    ),
  );

export const getStorage = createServerFn()
  .middleware([requireAdmin])
  .handler(() => service.getStorage(createDb(env.DB), env.STORAGE_PLAN));
