import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { getProduct } from '@/lib/products';
import { freeOrderSchema, tokenSchema, reviewSchema, orderStatusSchema } from './launch-schemas';

export const createFreeOrder = createServerFn({ method: 'POST' }).inputValidator(v => freeOrderSchema.parse(v)).handler(async ({ data }) => {
  const product = getProduct(data.slug);
  if (!product) throw new Error('This service is unavailable.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('orders').insert({ product_slug: product.slug, product_name: product.name, price_pkr: 0, total_pkr: 0, is_free: true, agent_help: false, customer_name: data.name, customer_email: data.email, customer_whatsapp: data.whatsapp, payment_status: 'free', order_status: 'Free Order' }).select('id, access_token').single();
  if (error?.code === '23505') throw new Error('You have already claimed this product with this email or WhatsApp number. One free order per product is available.');
  if (error || !order) throw new Error('Could not save your free project. Please try again.');
  return { id: order.id, token: order.access_token };
});
export const getOrderByToken = createServerFn({ method: 'GET' }).inputValidator(v => tokenSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('orders').select('id, product_name, product_slug, customer_name, order_status, is_free, final_file_name, final_file_path, downloaded_at').eq('access_token', data.token).or('is_free.eq.true,payment_status.eq.paid').maybeSingle();
  if (error) throw new Error('Could not load your order.');
  if (!order) return null;
  const { data: review } = await supabaseAdmin.from('reviews').select('id').eq('order_id', order.id).maybeSingle();
  return { id: order.id, productName: order.product_name, productSlug: order.product_slug, customerName: order.customer_name, orderStatus: order.order_status, isFree: order.is_free, fileName: order.final_file_name, hasFile: Boolean(order.final_file_path), downloaded: Boolean(order.downloaded_at), reviewed: Boolean(review) };
});
export const submitReview = createServerFn({ method: 'POST' }).inputValidator(v => reviewSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, product_name, product_slug, downloaded_at').eq('access_token', data.token).maybeSingle();
  if (!order?.downloaded_at) throw new Error('Download your final file before leaving a review.');
  const { error } = await supabaseAdmin.from('reviews').insert({ order_id: order.id, product_slug: order.product_slug, product_name: order.product_name, rating: data.rating, name: data.name, comment: data.comment, approved: false });
  if (error?.code === '23505') throw new Error('You have already submitted a review for this order.');
  if (error) throw new Error('Could not save your review. Please try again.');
  return { ok: true };
});
export const listOrders = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!admin) throw new Error('Forbidden');
  const { data, error } = await context.supabase.from('orders').select('id, access_token, product_name, customer_name, customer_email, customer_whatsapp, total_pkr, payment_status, order_status, final_file_name, is_free').order('created_at', { ascending: false });
  if (error) throw new Error('Could not load orders.');
  return data;
});
export const updateOrderStatus = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => orderStatusSchema.parse(v)).handler(async ({ data, context }) => {
  const { data: admin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!admin) throw new Error('Forbidden');
  const { error } = await context.supabase.from('orders').update({ order_status: data.orderStatus }).eq('id', data.id);
  if (error) throw new Error('Could not update the order.');
  return { ok: true };
});
export const attachDelivery = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid(), path: z.string().max(250), name: z.string().trim().min(1).max(150) }).parse(v)).handler(async ({ data, context }) => {
  const { data: admin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!admin) throw new Error('Forbidden');
  if (!data.path.startsWith(`${data.id}/`) || data.path.includes('..')) throw new Error('Invalid delivery file.');
  const { data: files, error: fileError } = await context.supabase.storage.from('order-deliveries').list(data.id);
  if (fileError || !files?.some(f => `${data.id}/${f.name}` === data.path)) throw new Error('Upload the final file first.');
  const { error } = await context.supabase.from('orders').update({ final_file_path: data.path, final_file_name: data.name, downloaded_at: null, order_status: 'Delivered' }).eq('id', data.id);
  if (error) throw new Error('Could not attach the final file.');
  return { ok: true };
});
