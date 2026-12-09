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
