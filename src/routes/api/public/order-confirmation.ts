import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

/**
 * Called by the browser when Paddle checkout completes.
 * Paid kit orders work like free launch orders: the order is saved,
 * AI creates 4 drafts, admin reviews and sends one to the client
 * from the dashboard. Buyer and admin get confirmation emails.
 * Payment truth still comes from the verified Paddle webhook.
 */
const KIT_BRIEFS: Record<string, { slug: string; caption: string }> = {
  'Feed Starter Pack': { slug: 'feed-starter-pack', caption: '60 Instagram layouts, 20 story frames, caption cheat-sheet' },
  'Brand Book Kit': { slug: 'brand-book-kit', caption: '48-page brand guidelines template' },
  'Kraft Packaging Mockups': { slug: 'packaging-mockups', caption: '14 packaging mockup scenes, smart-object labels' },
  'Ledger Dashboard Kit': { slug: 'ledger-dashboard-kit', caption: 'Finance dashboard UI kit, 120+ components' },
  'Highlight Covers': { slug: 'story-highlight-covers', caption: '80 Instagram highlight covers, editable colours' },
};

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
        const { email, productName, transactionId } = parsed.data;
        const kit = KIT_BRIEFS[productName];
        const isPlan = /plan$/i.test(productName);
        let orderId: string | null = null;
        let token: string | undefined;
        try {
          const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
          const existing = transactionId
            ? await supabaseAdmin.from('orders').select('id, access_token').eq('stripe_session_id', transactionId).maybeSingle()
            : { data: null };
          if (existing.data) {
            orderId = existing.data.id;
            token = existing.data.access_token;
          } else {
            const { data: order } = await supabaseAdmin.from('orders').insert({
              product_slug: kit?.slug ?? productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
              product_name: productName,
              price_pkr: 0, total_pkr: 0, agent_help: false, is_free: false,
              customer_name: email.split('@')[0] || 'Customer',
              customer_email: email,
              customer_whatsapp: 'Not given',
              payment_status: 'paid',
              order_status: isPlan ? 'New' : 'Details Submitted',
              stripe_session_id: transactionId ?? null,
              brief: isPlan ? null : {
                businessName: 'Grow & Graphics',
                headline: productName,
                caption: kit?.caption ?? productName,
                subtext: kit?.caption ?? '',
                colours: '#0f2a43, #2ec4b6, #f2b705',
                cta: 'Available now',
              },
              generation_state: 'idle',
            }).select('id, access_token').single();
            orderId = order?.id ?? null;
            token = order?.access_token;
          }
          // AI creates the 4 drafts now, same as free launch orders.
          if (orderId && !isPlan) {
            const { data: claimed } = await supabaseAdmin.rpc('claim_order_generation', { _order_id: orderId });
            if (claimed) {
              try {
                const { runDraftGeneration } = await import('@/lib/drafts.server');
                await runDraftGeneration(orderId, {});
              } catch (e) {
                await supabaseAdmin.from('orders').update({
                  generation_state: 'failed',
                  generation_error: e instanceof Error ? e.message : 'AI generation failed.',
                  generation_lease_until: null,
                }).eq('id', orderId);
              }
            }
          }
        } catch { /* emails below still go out */ }
        const { sendEmail, orderConfirmedEmail, adminSaleEmail, ADMIN_EMAIL } = await import('@/lib/email.server');
        const customer = await sendEmail({ to: email, ...orderConfirmedEmail({ productName, transactionId, token }) });
        const admin = await sendEmail({ to: ADMIN_EMAIL, ...adminSaleEmail({ productName, customerEmail: email, transactionId, eventType: 'checkout.completed' }) });
        return Response.json({ sent: customer.sent, adminSent: admin.sent, orderId });
      },
    },
  },
});
