import { createFileRoute } from '@tanstack/react-router';
import { tokenSchema } from '@/lib/launch-schemas';
export const Route = createFileRoute('/api/public/order-download')({ server: { handlers: { GET: async ({ request }) => {
  const parsed = tokenSchema.safeParse({ token: new URL(request.url).searchParams.get('token') });
  if (!parsed.success) return new Response('Invalid order link', { status: 404 });
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, order_status, client_approved_at, final_file_path, final_file_name, draft_bundle_path, draft_bundle_name, draft_file_path, draft_file_name').eq('access_token', parsed.data.token).or('is_free.eq.true,payment_status.eq.paid').maybeSingle();
  if (!order || !['Delivered','First Draft Ready for Client Review'].includes(order.order_status)) return new Response('File is not ready', { status: 404 });
  const delivered = order.order_status === 'Delivered' && Boolean(order.client_approved_at);
  const path = delivered ? order.final_file_path : order.draft_bundle_path || order.draft_file_path;
  const name = delivered ? order.final_file_name : order.draft_bundle_name || order.draft_file_name;
  if (!path) return new Response('File is not ready', { status: 404 });
  const { data: file, error } = await supabaseAdmin.storage.from('order-deliveries').download(path);
  if (error || !file) return new Response('Could not download file', { status: 503 });
  if (delivered) { const { error: saveError } = await supabaseAdmin.from('orders').update({ downloaded_at: new Date().toISOString() }).eq('id', order.id); if (saveError) return new Response('Could not record download', { status: 503 }); }
  return new Response(file, { headers: { 'Content-Type': file.type || 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name || 'design-files')}`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
} } } });
