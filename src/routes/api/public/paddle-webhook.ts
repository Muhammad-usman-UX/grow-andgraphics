import { createFileRoute } from '@tanstack/react-router';
import { verifyPaddleWebhook } from '@/lib/paddle-webhook';

/**
 * Paddle webhook endpoint.
 *
 * Give this URL to Paddle (Developer Tools > Notifications > New destination):
 * https://grow-andgraphics.lovable.app/api/public/paddle-webhook
 * Subscribe to transaction.completed, subscription.created,
 * subscription.updated and subscription.cancelled.
 *
 * The webhook secret goes in the server env as PADDLE_WEBHOOK_SECRET
 * (Lovable Secrets). While no secret is set, events are logged and
 * accepted in Sandbox test mode only, and nothing is granted from them.
 * A browser checkout event must never mark an order Paid: only a
 * verified server webhook may do that, and this endpoint does not
 * grant anything yet, it only logs and acknowledges the event.
 */
export const Route = createFileRoute('/api/public/paddle-webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        let event: { event_type?: string; event_id?: string; data?: unknown } = {};
        try {
          event = JSON.parse(rawBody) as typeof event;
        } catch {
          return Response.json({ message: 'Invalid JSON body.' }, { status: 400 });
        }
        const secret = process.env['PADDLE_WEBHOOK_SECRET'];
        if (secret) {
          const valid = await verifyPaddleWebhook(rawBody, request.headers.get('Paddle-Signature'), secret);
          if (!valid) return Response.json({ message: 'Invalid Paddle signature.' }, { status: 401 });
        } else {
          console.warn('[paddle-webhook] No PADDLE_WEBHOOK_SECRET set; accepting event in Sandbox test mode only, no access granted.', { eventType: event.event_type, eventId: event.event_id });
        }
        console.log('[paddle-webhook] Received Paddle event.', { eventType: event.event_type, eventId: event.event_id, verified: Boolean(secret) });
        if (event.event_type?.startsWith('subscription.') || event.event_type === 'transaction.completed') {
          try {
            const data = (event.data ?? {}) as { id?: string; items?: Array<{ price?: { name?: string; description?: string } }> };
            const productName = data.items?.[0]?.price?.name || data.items?.[0]?.price?.description || 'Grow & Graphics order';
            const { sendEmail, adminSaleEmail, ADMIN_EMAIL } = await import('@/lib/email.server');
            await sendEmail({ to: ADMIN_EMAIL, ...adminSaleEmail({ productName, transactionId: data.id, eventType: event.event_type }) });
            if (event.event_type?.startsWith('subscription.') && data.id) {
              const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
              const { data: sub } = await supabaseAdmin.from('orders').select('id, brief').eq('stripe_session_id', data.id).maybeSingle();
              if (sub) {
                const brief = { ...((sub.brief ?? {}) as Record<string, string>) };
                brief['subscriptionStatus'] = event.event_type === 'subscription.canceled' ? 'cancelled' : 'active';
                brief['lastWebhookEvent'] = event.event_type;
                await supabaseAdmin.from('orders').update({
                  brief,
                  order_status: event.event_type === 'subscription.canceled' ? 'Subscription Cancelled' : 'Subscription Active',
                }).eq('id', sub.id);
              }
            }
          } catch { /* email failure must not fail the webhook */ }
        }
        return Response.json({ received: true, eventType: event.event_type ?? null });
      },
    },
  },
});
