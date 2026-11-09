import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { getProduct } from '@/lib/products';
import {
  freeOrderSchema,
  tokenSchema,
  reviewSchema,
  orderStatusSchema,
  briefSchemas,
  submitBriefSchema,
  changeRequestSchema,
  regenerateSchema,
  askDetailsSchema,
  canRequestChanges,
  type BriefSlug,
} from './launch-schemas';

/** Initial draft + at most 2 regenerations per free order. */
const MAX_DRAFT_VERSIONS = 3;

export const createFreeOrder = createServerFn({ method: 'POST' }).inputValidator(v => freeOrderSchema.parse(v)).handler(async ({ data }) => {
  const product = getProduct(data.slug);
  if (!product) throw new Error('This service is unavailable.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('orders').insert({ product_slug: product.slug, product_name: product.name, price_pkr: 0, total_pkr: 0, is_free: true, agent_help: false, customer_name: data.name, customer_email: data.email, customer_whatsapp: data.whatsapp, payment_status: 'free', order_status: 'Client Confirmed' }).select('id, access_token').single();
  if (error?.code === '23505') throw new Error('You have already claimed this product with this email or WhatsApp number. One free order per product is available.');
  if (error || !order) throw new Error('Could not save your free project. Please try again.');
  return { id: order.id, token: order.access_token };
});

export const getOrderByToken = createServerFn({ method: 'GET' }).inputValidator(v => tokenSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('orders').select('id, product_name, product_slug, customer_name, order_status, is_free, final_file_name, final_file_path, downloaded_at, brief, admin_note, draft_file_name, draft_file_path, revision_count').eq('access_token', data.token).or('is_free.eq.true,payment_status.eq.paid').maybeSingle();
  if (error) throw new Error('Could not load your order.');
  if (!order) return null;
  const { data: review } = await supabaseAdmin.from('reviews').select('id').eq('order_id', order.id).maybeSingle();
  const draftVisible = order.order_status === 'First Draft Ready for Client Review' && Boolean(order.draft_file_path);
  return {
    id: order.id,
    productName: order.product_name,
    productSlug: order.product_slug,
    customerName: order.customer_name,
    orderStatus: order.order_status,
    isFree: order.is_free,
    fileName: order.final_file_name,
    hasFile: Boolean(order.final_file_path),
    downloaded: Boolean(order.downloaded_at),
    reviewed: Boolean(review),
    hasBrief: Boolean(order.brief),
    adminNote: order.admin_note,
    draftVisible,
    draftFileName: draftVisible ? order.draft_file_name : null,
    revisionCount: order.revision_count,
    canRequestChanges: canRequestChanges(order.revision_count),
  };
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

/** Step 2: the client submits their project brief, then the first AI draft is generated. */
export const submitBrief = createServerFn({ method: 'POST' }).inputValidator(v => submitBriefSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, product_slug, product_name, customer_name, order_status').eq('access_token', data.token).maybeSingle();
  if (!order) throw new Error('This link is not valid.');
  if (!['Client Confirmed', 'Details Submitted'].includes(order.order_status)) throw new Error('Your project details are already in progress.');
  const schema = briefSchemas[order.product_slug as BriefSlug];
  if (!schema) throw new Error('This service is unavailable.');
  const brief = schema.parse(data.brief);
  const { error } = await supabaseAdmin.from('orders').update({ brief, reference_file_path: data.referenceFilePath ?? null, admin_note: null, order_status: 'Details Submitted' }).eq('id', order.id);
  if (error) throw new Error('Could not save your project details. Please try again.');
  try {
    const { runDraftGeneration, ADMIN_NOTIFY_EMAIL } = await import('./drafts.server');
    await runDraftGeneration(order.id);
    const { sendEmail, adminDraftEmail } = await import('./email.server');
    const mail = adminDraftEmail({ productName: order.product_name, customerName: order.customer_name });
    await sendEmail({ to: ADMIN_NOTIFY_EMAIL, ...mail });
    return { draftReady: true };
  } catch {
    // Brief is saved; the studio can regenerate the draft from the admin dashboard.
    return { draftReady: false };
  }
});

/** Client approves the first draft: it becomes the final delivery. */
export const approveDraft = createServerFn({ method: 'POST' }).inputValidator(v => tokenSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, order_status, draft_file_path, draft_file_name').eq('access_token', data.token).maybeSingle();
  if (!order) throw new Error('This link is not valid.');
  if (order.order_status !== 'First Draft Ready for Client Review' || !order.draft_file_path) throw new Error('There is no draft waiting for your approval.');
  const { error } = await supabaseAdmin.from('orders').update({ final_file_path: order.draft_file_path, final_file_name: order.draft_file_name, downloaded_at: null, order_status: 'Delivered' }).eq('id', order.id);
  if (error) throw new Error('Could not approve the draft. Please try again.');
  return { ok: true };
});

/** Client requests changes on the draft (max 2 rounds); the AI regenerates it. */
export const requestChanges = createServerFn({ method: 'POST' }).inputValidator(v => changeRequestSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, order_status, revision_count').eq('access_token', data.token).maybeSingle();
  if (!order) throw new Error('This link is not valid.');
  if (order.order_status !== 'First Draft Ready for Client Review') throw new Error('There is no draft waiting for your review.');
  if (!canRequestChanges(order.revision_count)) throw new Error('You have used both revision rounds for this free order.');
  const { count } = await supabaseAdmin.from('order_drafts').select('id', { count: 'exact', head: true }).eq('order_id', order.id);
  if ((count ?? 0) >= MAX_DRAFT_VERSIONS) throw new Error('This order has reached its regeneration limit.');
  const { error } = await supabaseAdmin.from('orders').update({ revision_count: order.revision_count + 1, client_change_request: data.comment, order_status: 'Needs Work' }).eq('id', order.id);
  if (error) throw new Error('Could not send your changes. Please try again.');
  try {
    const { runDraftGeneration } = await import('./drafts.server');
    await runDraftGeneration(order.id, { note: data.comment });
    return { draftReady: true };
  } catch {
    return { draftReady: false };
  }
});

/** Signed preview URL for the client to view the approved draft. */
export const getClientDraftUrl = createServerFn({ method: 'GET' }).inputValidator(v => tokenSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('order_status, draft_file_path').eq('access_token', data.token).maybeSingle();
  if (!order?.draft_file_path || order.order_status !== 'First Draft Ready for Client Review') throw new Error('No draft is available to preview yet.');
  const { data: signed, error } = await supabaseAdmin.storage.from('order-deliveries').createSignedUrl(order.draft_file_path, 3600);
  if (error || !signed) throw new Error('Could not load the draft preview.');
  return { url: signed.signedUrl };
});

async function requireAdmin(context: { supabase: any; userId: string }) {
  const { data: admin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!admin) throw new Error('Forbidden');
}

export const listOrders = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context);
  const { data, error } = await context.supabase.from('orders').select('id, access_token, product_name, customer_name, customer_email, customer_whatsapp, total_pkr, payment_status, order_status, final_file_name, is_free').order('created_at', { ascending: false });
  if (error) throw new Error('Could not load orders.');
  return data;
});

export const updateOrderStatus = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => orderStatusSchema.parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { error } = await context.supabase.from('orders').update({ order_status: data.orderStatus }).eq('id', data.id);
  if (error) throw new Error('Could not update the order.');
  return { ok: true };
});

export const attachDelivery = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid(), path: z.string().max(250), name: z.string().trim().min(1).max(150) }).parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  if (!data.path.startsWith(`${data.id}/`) || data.path.includes('..')) throw new Error('Invalid delivery file.');
  const { data: files, error: fileError } = await context.supabase.storage.from('order-deliveries').list(data.id);
  if (fileError || !files?.some(f => `${data.id}/${f.name}` === data.path)) throw new Error('Upload the final file first.');
  const { error } = await context.supabase.from('orders').update({ final_file_path: data.path, final_file_name: data.name, downloaded_at: null, order_status: 'Delivered' }).eq('id', data.id);
  if (error) throw new Error('Could not attach the final file.');
  return { ok: true };
});

/** Orders that have a brief or draft, for the admin Drafts tab. */
export const listDrafts = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context);
  const { data, error } = await context.supabase
    .from('orders')
    .select('id, product_name, product_slug, customer_name, customer_email, order_status, brief, draft_file_name, draft_file_path, draft_prompt, admin_note, client_change_request, revision_count, created_at')
    .not('brief', 'is', null)
    .order('created_at', { ascending: false });
  if (error) throw new Error('Could not load drafts.');
  return data;
});

export const getDraftFileUrl = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { data: order } = await context.supabase.from('orders').select('draft_file_path').eq('id', data.id).maybeSingle();
  if (!order?.draft_file_path) throw new Error('No draft file yet.');
  const { data: signed, error } = await context.supabase.storage.from('order-deliveries').createSignedUrl(order.draft_file_path, 3600);
  if (error || !signed) throw new Error('Could not load the draft preview.');
  return { url: signed.signedUrl };
});

/** APPROVE & SEND TO CLIENT — the only way a client gets to see a draft. */
export const approveAndSendDraft = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { data: order } = await context.supabase.from('orders').select('id, order_status, draft_file_path, customer_name, customer_email, product_name, access_token').eq('id', data.id).maybeSingle();
  if (!order) throw new Error('Order not found.');
  if (order.order_status !== 'Draft Ready for Admin Review' || !order.draft_file_path) throw new Error('This order has no draft waiting for review.');
  const { error } = await context.supabase.from('orders').update({ order_status: 'First Draft Ready for Client Review' }).eq('id', order.id);
  if (error) throw new Error('Could not approve the draft.');
  const { sendEmail, draftReadyEmail } = await import('./email.server');
  const mail = draftReadyEmail({ name: order.customer_name, productName: order.product_name, token: order.access_token });
  await sendEmail({ to: order.customer_email, ...mail });
  return { ok: true };
});

/** NEEDS WORK / IMPROVE IT — regenerates the draft with a note and/or edited prompt. */
export const regenerateDraft = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => regenerateSchema.parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { count } = await context.supabase.from('order_drafts').select('id', { count: 'exact', head: true }).eq('order_id', data.id);
  if ((count ?? 0) >= MAX_DRAFT_VERSIONS) throw new Error('This order has reached its regeneration limit.');
  try {
    const { runDraftGeneration } = await import('./drafts.server');
    await runDraftGeneration(data.id, { note: data.note, promptOverride: data.prompt });
    return { ok: true };
  } catch (e) {
    throw new Error(e instanceof Error ? e.message : 'Could not regenerate the draft.');
  }
});

/** Ask Client for More Details — sends the order back to the brief step with a note. */
export const askClientDetails = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => askDetailsSchema.parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { error } = await context.supabase.from('orders').update({ admin_note: data.note, order_status: 'Client Confirmed' }).eq('id', data.id);
  if (error) throw new Error('Could not send the request.');
  return { ok: true };
});
