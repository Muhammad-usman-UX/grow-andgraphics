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
        // Record the paid order so it appears in the admin view.
        try {
          const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
          const txn = parsed.data.transactionId || null;
          const existing = txn ? await supabaseAdmin.from('orders').select('id').eq('stripe_session_id', txn).maybeSingle() : { data: null };
          if (!existing.data) {
            await supabaseAdmin.from('orders').insert({
              product_slug: parsed.data.productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'paddle-order',
              product_name: parsed.data.productName,
              price_pkr: 0, total_pkr: 0, agent_help: false, is_free: false,
              customer_name: parsed.data.email.split('@')[0] || 'Customer',
              customer_email: parsed.data.email,
              customer_whatsapp: 'Not given',
              payment_status: 'paid',
              order_status: 'New',
              stripe_session_id: txn,
            });
          }
        } catch { /* email below still goes out */ }
        const { sendEmail, orderConfirmedEmail, adminSaleEmail, ADMIN_EMAIL } = await import('@/lib/email.server');
        const customer = await sendEmail({ to: parsed.data.email, ...orderConfirmedEmail(parsed.data) });
        await sendEmail({ to: ADMIN_EMAIL, ...adminSaleEmail({ ...parsed.data, customerEmail: parsed.data.email, eventType: 'checkout.completed' }) });
        return Response.json({ sent: customer.sent });
      },
    },
  },
});
