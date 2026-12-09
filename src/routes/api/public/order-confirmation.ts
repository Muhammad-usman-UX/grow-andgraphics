import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

/**
 * Called by the browser when Paddle checkout completes, so the buyer
 * gets a Grow & Graphics order confirmation email, not only the
 * Paddle payment receipt. Payment truth still comes from the
 * verified Paddle webhook, this only sends the confirmation email.
 */
export const Route = createFileRoute('/api/public/order-confirmation')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const schema = z.object({
          email: z.string().email().max(200),
          productName: z.string().trim().min(1).max(120),
          transactionId: z.string().trim().max(80).optional(),
        });
        const parsed = schema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ message: 'Invalid confirmation details.' }, { status: 400 });
        const { sendEmail, orderConfirmedEmail, adminSaleEmail, ADMIN_EMAIL } = await import('@/lib/email.server');
        const customer = await sendEmail({ to: parsed.data.email, ...orderConfirmedEmail(parsed.data) });
        await sendEmail({ to: ADMIN_EMAIL, ...adminSaleEmail({ ...parsed.data, customerEmail: parsed.data.email, eventType: 'checkout.completed' }) });
        return Response.json({ sent: customer.sent });
      },
    },
  },
});
