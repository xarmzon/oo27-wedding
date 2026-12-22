import { env } from 'cloudflare:workers';
import {
  orderIdSchema,
  orderSearchSchema,
  packageIdSchema,
  recordPaymentSchema,
  reorderPackagesSchema,
  savePackageSchema,
  setOrderStatusSchema,
  updateOrderSchema,
} from '@oo27/core/aso-ebi';
import { createDb } from '@oo27/db';
import { notFound } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { requireAdmin } from '../auth/require-admin.ts';
import * as orders from '../services/aso-orders.ts';
import * as packages from '../services/aso-packages.ts';

async function orNotFound(done: Promise<boolean>) {
  if (!(await done)) throw notFound();
}

export const listOrders = createServerFn()
  .middleware([requireAdmin])
  .validator(orderSearchSchema)
  .handler(({ data }) => orders.listOrders(createDb(env.DB), data));

export const paymentDetails = createServerFn()
  .middleware([requireAdmin])
  .handler(() => orders.paymentDetails(createDb(env.DB)));

export const updateOrder = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(updateOrderSchema)
  .handler(({ data, context }) =>
    orNotFound(orders.updateOrder(createDb(env.DB), context.adminEmail, data.id, data.form)),
  );

export const recordPayment = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(recordPaymentSchema)
  .handler(({ data, context }) =>
    orNotFound(orders.recordPayment(createDb(env.DB), context.adminEmail, data.id, data.form)),
  );

export const setOrderStatus = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(setOrderStatusSchema)
  .handler(({ data, context }) =>
    orNotFound(orders.setOrderStatus(createDb(env.DB), context.adminEmail, data.id, data.status)),
  );

export const removeOrder = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(orderIdSchema)
  .handler(({ data, context }) => orders.removeOrder(createDb(env.DB), context.adminEmail, data));

export const restoreOrder = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(orderIdSchema)
  .handler(({ data, context }) => orders.restoreOrder(createDb(env.DB), context.adminEmail, data));

export const exportOrders = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(orderSearchSchema)
  .handler(({ data }) => orders.exportOrders(createDb(env.DB), data));

export const listPackages = createServerFn()
  .middleware([requireAdmin])
  .handler(() => packages.listPackages(createDb(env.DB)));

export const savePackage = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(savePackageSchema)
  .handler(({ data, context }) =>
    orNotFound(packages.savePackage(createDb(env.DB), context.adminEmail, data.id, data.form)),
  );

export const reorderPackages = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(reorderPackagesSchema)
  .handler(({ data, context }) =>
    packages.reorderPackages(createDb(env.DB), context.adminEmail, data.ids),
  );

export const removePackage = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(packageIdSchema)
  .handler(({ data, context }) =>
    orNotFound(packages.removePackage(createDb(env.DB), context.adminEmail, data)),
  );

export const restorePackage = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(packageIdSchema)
  .handler(({ data, context }) =>
    packages.restorePackage(createDb(env.DB), context.adminEmail, data),
  );
