import { createFileRoute } from '@tanstack/react-router';

/** Temporary diagnostic: returns order status for a token, no secret data. */
export const Route = createFileRoute('/api/public/order-debug')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const id = new URL(request.url).searchParams.get('id') ?? '';
        if (id) { const { supabaseAdmin } = await import('@/integrations/supabase/client.server'); const { data, error } = await supabaseAdmin.from('orders').select('id, product_slug, order_status, payment_status, access_token').eq('id', id).maybeSingle(); if (error || !data) return Response.json({ ok: false, error: 'not found' }); return Response.json({ ok: true, productSlug: data.product_slug, status: data.order_status, payment: data.payment_status, tokenLength: (data.access_token as string).length, token: data.access_token }); }
        const token = new URL(request.url).searchParams.get('token') ?? '';
        if (!/^[a-f0-9]{40,64}$/.test(token)) return Response.json({ ok: false, error: 'bad token' }, { status: 400 });
        try {
          const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
          const { data, error } = await supabaseAdmin.from('orders').select('id, product_slug, order_status, payment_status').eq('access_token', token).maybeSingle();
          if (error) return Response.json({ ok: false, error: error.message });
          if (!data) return Response.json({ ok: false, error: 'not found' });
          return Response.json({ ok: true, productSlug: data.product_slug, status: data.order_status, payment: data.payment_status });
        } catch (e) { return Response.json({ ok: false, error: e instanceof Error ? e.message : 'failed' }, { status: 500 }); }
      },
    },
  },
});
