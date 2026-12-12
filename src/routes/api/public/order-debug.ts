import { createFileRoute } from '@tanstack/react-router';

/** Removed: temporary diagnostic endpoint, now disabled. */
export const Route = createFileRoute('/api/public/order-debug')({
  server: {
    handlers: {
      GET: async () => Response.json({ ok: false, error: 'gone' }, { status: 410 }),
    },
  },
});
