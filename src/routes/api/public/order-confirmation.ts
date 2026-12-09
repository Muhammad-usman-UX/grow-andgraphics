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
          subscriptionId: z.string().trim().max(80).optional(),
        });
        const parsed = schema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ message: 'Invalid confirmation details.' }, { status: 400 });
        const { email, productName, transactionId, subscriptionId } = parsed.data;
        const kit = KIT_BRIEFS[productName];
        const isPlan = /plan$/i.test(productName);
        const planQuota = /weekly/i.test(productName) ? 10 : /monthly/i.test(productName) ? 30 : /yearly/i.test(productName) ? 200 : /lifetime/i.test(productName) ? 999999 : 0;
        const planDays = /weekly/i.test(productName) ? 7 : /monthly/i.test(productName) ? 30 : /yearly/i.test(productName) ? 365 : 36500;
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
              order_status: isPlan ? 'Subscription Active' : 'Client Confirmed',
              stripe_session_id: subscriptionId ?? transactionId ?? null,
              brief: isPlan ? {
                plan: productName,
                quota: String(planQuota),
                used: '0',
                remaining: String(planQuota),
                subscriptionStatus: 'active',
                subscriptionId: subscriptionId ?? '',
                startedAt: new Date().toISOString(),
                expiresAt: new Date(Date.now() + planDays * 86400000).toISOString(),
              } : null,
              generation_state: 'idle',
            }).select('id, access_token').single();
            orderId = order?.id ?? null;
            token = order?.access_token;
          }
          // Paid kits: client fills the Step 2 form on their order page,
          // then AI creates 4 sample versions for admin approval.
        } catch { /* emails below still go out */ }
        if (!isPlan) { const { consumeSubscriptionQuota } = await import('@/lib/account.functions'); await consumeSubscriptionQuota(email); }
        const { sendEmail, orderConfirmedEmail, adminSaleEmail, ADMIN_EMAIL } = await import('@/lib/email.server');
        const customer = await sendEmail({ to: email, ...orderConfirmedEmail({ productName, transactionId, token }) });
        const admin = await sendEmail({ to: ADMIN_EMAIL, ...adminSaleEmail({ productName, customerEmail: email, transactionId, eventType: 'checkout.completed' }) });
        return Response.json({ sent: customer.sent, adminSent: admin.sent, orderId, token });
      },
    },
  },
});
