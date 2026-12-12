import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

/**
 * Customer account: orders and subscription matched by the signed-in
 * email. The access token is verified server-side, then orders are
 * read with the service role for that email only.
 */
export const getMyAccount = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ accessToken: z.string().min(10).max(4000) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: userData, error } = await supabaseAdmin.auth.getUser(data.accessToken);
    if (error || !userData.user?.email) throw new Error('Please sign in again.');
    const email = userData.user.email.toLowerCase();
    const { data: orders } = await supabaseAdmin
      .from('orders')
      .select('id, product_slug, product_name, order_status, payment_status, access_token, brief, created_at')
      .eq('email_key', email)
      .order('created_at', { ascending: false })
      .limit(100);
    const rows = orders ?? [];
    const subscriptions = rows
      .filter((o) => o.order_status.startsWith('Subscription'))
      .map((o) => {
        const brief = (o.brief ?? {}) as Record<string, string>;
        return {
          id: o.id,
          plan: brief['plan'] ?? o.product_name,
          status: o.order_status,
          quota: Number(brief['quota'] ?? 0),
          used: Number(brief['used'] ?? 0),
          remaining: Number(brief['remaining'] ?? brief['quota'] ?? 0),
          expiresAt: brief['expiresAt'] ?? '',
        };
      });
    return {
      email,
      subscriptions,
      orders: rows
        .filter((o) => !o.order_status.startsWith('Subscription'))
        .map((o) => ({
          id: o.id,
          productName: o.product_name,
          status: o.order_status,
          paymentStatus: o.payment_status,
          token: o.access_token,
          createdAt: o.created_at,
          subscriptionId: ((o.brief ?? {}) as Record<string, string>)['subscriptionId'] ?? '',
        })),
    };
  });

/** Count one product against the buyer's active subscription, if any. */
export async function consumeSubscriptionQuota(email: string): Promise<void> {
  try {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: sub } = await supabaseAdmin
      .from('orders')
      .select('id, brief')
      .eq('email_key', email.toLowerCase())
      .eq('order_status', 'Subscription Active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!sub) return;
    const brief = { ...((sub.brief ?? {}) as Record<string, string>) };
    const quota = Number(brief['quota'] ?? 0);
    const used = Number(brief['used'] ?? 0) + 1;
    brief['used'] = String(used);
    brief['remaining'] = String(Math.max(0, quota - used));
    await supabaseAdmin.from('orders').update({ brief }).eq('id', sub.id);
  } catch { /* quota tracking never blocks an order */ }
}

const ORDERABLE = [
  { slug: 'logo-design', name: 'Logo Design' },
  { slug: 'instagram-post', name: 'Instagram Post' },
  { slug: 'facebook-banner', name: 'Facebook Banner' },
  { slug: 'ui-ux-audit', name: 'UI/UX Audit' },
  { slug: 'feed-starter-pack', name: 'Feed Starter Pack' },
  { slug: 'brand-book-kit', name: 'Brand Book Kit' },
  { slug: 'packaging-mockups', name: 'Kraft Packaging Mockups' },
  { slug: 'ledger-dashboard-kit', name: 'Ledger Dashboard Kit' },
  { slug: 'story-highlight-covers', name: 'Highlight Covers' },
];

/** Place a product order using an active subscription. No payment, quota is used. */
export const createSubscriptionOrder = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ accessToken: z.string().min(10).max(4000), subscriptionId: z.string().uuid(), productSlug: z.string().min(1).max(60) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: userData, error } = await supabaseAdmin.auth.getUser(data.accessToken);
    if (error || !userData.user?.email) throw new Error('Please sign in again.');
    const email = userData.user.email.toLowerCase();
    const product = ORDERABLE.find((p) => p.slug === data.productSlug);
    if (!product) throw new Error('That product is not available.');
    const { data: sub } = await supabaseAdmin.from('orders').select('id, brief').eq('id', data.subscriptionId).eq('email_key', email).eq('order_status', 'Subscription Active').maybeSingle();
    if (!sub) throw new Error('No active subscription found.');
    const brief = { ...((sub.brief ?? {}) as Record<string, string>) };
    const quota = Number(brief['quota'] ?? 0);
    const used = Number(brief['used'] ?? 0);
    if (quota <= 900000 && used >= quota) throw new Error('Your subscription quota is used up. Renew or upgrade to order more.');
    const { data: order, error: orderError } = await supabaseAdmin.from('orders').insert({
      product_slug: product.slug, product_name: product.name,
      price_pkr: 0, total_pkr: 0, agent_help: false, is_free: false,
      customer_name: email.split('@')[0] || 'Customer', customer_email: email, customer_whatsapp: 'Not given',
      payment_status: 'subscription', order_status: 'Client Confirmed',
      brief: { subscriptionId: sub.id, plan: brief['plan'] ?? '' },
      generation_state: 'idle',
    }).select('access_token').single();
    if (orderError || !order) throw new Error('Could not create the order. Please try again.');
    brief['used'] = String(used + 1);
    brief['remaining'] = String(Math.max(0, quota - (used + 1)));
    await supabaseAdmin.from('orders').update({ brief }).eq('id', sub.id);
    return { token: order.access_token };
  });
