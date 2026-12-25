import { createFileRoute } from '@tanstack/react-router';
import { siteContent } from '@/server/content.ts';
import { guard } from '@/server/guard.ts';
import { publicWrite } from '@/server/public-write.ts';
import { order } from '@/server/services/order.ts';

export const Route = createFileRoute('/api/aso-orders')({
  server: {
    handlers: {
      POST: ({ request }) =>
        publicWrite('order', request, guard(), async (db, data, ipHash) =>
          order(db, (await siteContent()).asoPackages, data, ipHash),
        ),
    },
  },
});
