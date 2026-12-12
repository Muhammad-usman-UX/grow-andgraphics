import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { draftIsVisible, reviewIsAllowed } from './order-rules';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { getProduct } from '@/lib/products';
import { assertSelectedDraft, type DraftChoice } from './draft-selection';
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

async function trySendEmail(mail: { to: string; subject: string; html: string; text: string }) {
  try {
    const { sendEmail } = await import('./email.server');
    await sendEmail(mail);
  } catch {
    // Order actions must keep working if email is paused or unavailable.
  }
}

export const createFreeOrder = createServerFn({ method: 'POST' }).inputValidator(v => freeOrderSchema.parse(v)).handler(async ({ data }) => {
  const product = getProduct(data.slug);
  if (!product) throw new Error('This service is unavailable.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('orders').insert({ product_slug: product.slug, product_name: product.name, price_pkr: 0, total_pkr: 0, is_free: true, agent_help: false, customer_name: data.name, customer_email: data.email, customer_whatsapp: data.whatsapp, payment_status: 'free', order_status: 'Client Confirmed' }).select('id, access_token').single();
  if (error?.code === '23505') throw new Error('You have already claimed this product with this email or WhatsApp number. One free order per product is available.');
  if (error || !order) throw new Error('Could not save your free project. Please try again.');
  const { ADMIN_EMAIL, adminNewOrderEmail } = await import('./email.server');
  await trySendEmail({ to: ADMIN_EMAIL, ...adminNewOrderEmail({ name: data.name, productName: product.name, token: order.access_token }) });
  return { id: order.id, token: order.access_token };
});

export const getOrderByToken = createServerFn({ method: 'GET' }).inputValidator(v => tokenSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order, error } = await supabaseAdmin.from('orders').select('id, product_name, product_slug, customer_name, order_status, is_free, final_file_name, final_file_path, downloaded_at, brief, admin_note, draft_file_name, draft_file_path, revision_count, generation_state, generation_error, client_approved_at, google_review_clicked, google_review_done').eq('access_token', data.token).or('is_free.eq.true,payment_status.eq.paid,payment_status.eq.subscription').maybeSingle();
  if (error) throw new Error('Could not load your order.');
  if (!order) return null;
  const { data: review } = await supabaseAdmin.from('reviews').select('id, rating').eq('order_id', order.id).maybeSingle();
  const draftVisible = draftIsVisible(order.order_status) && Boolean(order.draft_file_path);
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
    brief: order.brief as Record<string,string> | null,
    generationState: order.generation_state,
    generationError: order.generation_error,
    clientApproved: Boolean(order.client_approved_at),
    reviewRating: review?.rating ?? null,
    googleDone: order.google_review_done,
    googleClicked: order.google_review_clicked,
    adminNote: order.admin_note,
    draftVisible,
    draftFileName: draftVisible ? order.draft_file_name : null,
    revisionCount: order.revision_count,
    canRequestChanges: canRequestChanges(order.revision_count),
  };
});

export const submitReview = createServerFn({ method: 'POST' }).inputValidator(v => reviewSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, product_name, product_slug, downloaded_at, order_status, client_approved_at, customer_name, access_token').eq('access_token', data.token).maybeSingle();
  if (!order || !reviewIsAllowed(order.order_status, Boolean(order.client_approved_at), Boolean(order.downloaded_at))) throw new Error('Download your final file before leaving a review.');
  const { error } = await supabaseAdmin.from('reviews').insert({ order_id: order.id, product_slug: order.product_slug, product_name: order.product_name, rating: data.rating, name: data.name, comment: data.comment, approved: false });
  if (error?.code === '23505') throw new Error('You have already submitted a review for this order.');
  if (error) throw new Error('Could not save your review. Please try again.');
  const { ADMIN_EMAIL, adminReviewEmail } = await import('./email.server');
  await trySendEmail({ to: ADMIN_EMAIL, ...adminReviewEmail({ name: order.customer_name, productName: order.product_name, rating: data.rating, token: order.access_token }) });
  return { ok: true };
});

/** Step 2: the client submits their project brief, then the first AI draft is generated. */
export const submitBrief = createServerFn({ method: 'POST' }).inputValidator(v => submitBriefSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, product_slug, product_name, customer_name, order_status, access_token, brief').eq('access_token', data.token).maybeSingle();
  if (!order) throw new Error('This link is not valid.');
  if (!['Client Confirmed', 'Free Order', 'New'].includes(order.order_status)) throw new Error('Your project details are already in progress.');
  const schema = briefSchemas[order.product_slug as BriefSlug];
  if (!schema) throw new Error('This service is unavailable.');
  const brief = { ...((order.brief ?? {}) as Record<string, string>), ...schema.parse(data.brief) };
  if(data.referenceFilePath && (!data.referenceFilePath.startsWith(`${order.id}/reference-`)||data.referenceFilePath.includes('..'))) throw new Error('Invalid reference image.');
  const { error } = await supabaseAdmin.from('orders').update({ brief, reference_file_path: data.referenceFilePath ?? null, admin_note: null, order_status: 'Details Submitted' }).eq('id', order.id);
  if (error) throw new Error('Could not save your project details. Please try again.');
  const { ADMIN_EMAIL, adminBriefEmail } = await import('./email.server');
  await trySendEmail({ to: ADMIN_EMAIL, ...adminBriefEmail({ name: order.customer_name, productName: order.product_name, token: order.access_token }) });
  return { draftReady: false };
});

/** Client approves the first draft: it becomes the final delivery. */
export const approveDraft = createServerFn({ method: 'POST' }).inputValidator(v => tokenSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, order_status, draft_file_path, draft_file_name, draft_bundle_path, draft_bundle_name, customer_name, customer_email, product_name, access_token').eq('access_token', data.token).maybeSingle();
  if (!order) throw new Error('This link is not valid.');
  if (order.order_status !== 'First Draft Ready for Client Review' || !order.draft_file_path) throw new Error('There is no draft waiting for your approval.');
  const { error } = await supabaseAdmin.from('orders').update({ final_file_path: order.draft_bundle_path || order.draft_file_path, final_file_name: order.draft_bundle_name || order.draft_file_name, downloaded_at: null, client_approved_at: new Date().toISOString(), order_status: 'Delivered' }).eq('id', order.id);
  if (error) throw new Error('Could not approve the draft. Please try again.');
  const { finalDeliveredEmail } = await import('./email.server');
  await trySendEmail({ to: order.customer_email, ...finalDeliveredEmail({ name: order.customer_name, productName: order.product_name, token: order.access_token }) });
  return { ok: true };
});

/** Client requests changes on the draft (max 2 rounds); the AI regenerates it. */
export const requestChanges = createServerFn({ method: 'POST' }).inputValidator(v => changeRequestSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('id, order_status, revision_count, customer_name, customer_email, product_name, access_token').eq('access_token', data.token).maybeSingle();
  if (!order) throw new Error('This link is not valid.');
  if (order.order_status !== 'First Draft Ready for Client Review') throw new Error('There is no draft waiting for your review.');
  if (!canRequestChanges(order.revision_count)) throw new Error('You have used both revision rounds for this free order.');
  // Client revisions are capped by revision_count above (max 2).
  // Draft rows are 4 per round, so they must never be counted here.
  // Reset the generation round counter so the claim limit in the
  // database cannot block a valid client revision.
  const { error } = await supabaseAdmin.from('orders').update({ revision_count: order.revision_count + 1, client_change_request: data.comment, order_status: 'Needs Work', generation_state:'idle', generation_lease_until:null, generation_count: 1 }).eq('id', order.id);
  if (error) throw new Error('Could not send your changes. Please try again.');
  const { revisionRequestedEmail } = await import('./email.server');
  await trySendEmail({ to: order.customer_email, ...revisionRequestedEmail({ name: order.customer_name, productName: order.product_name, token: order.access_token }) });
  return { draftReady: false };
});

/** Signed preview URL for the client to view the approved draft. */

/** SVG drafts are previewed inline, storage URLs download instead of rendering. */
async function svgPreview(supabase: any, path: string): Promise<string | null> {
  if (!path.endsWith('.svg')) return null;
  const { data } = await supabase.storage.from('order-deliveries').download(path);
  if (!data) return null;
  const text = await data.text();
  return text.replace(/<script[\s\S]*?<\/script>/gi, '').slice(0, 2_000_000);
}

export const getClientDraftUrl = createServerFn({ method: 'GET' }).inputValidator(v => tokenSchema.parse(v)).handler(async ({ data }) => {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data: order } = await supabaseAdmin.from('orders').select('order_status, draft_file_path').eq('access_token', data.token).maybeSingle();
  if (!order?.draft_file_path || !draftIsVisible(order.order_status)) throw new Error('No draft is available to preview yet.');
  const { data: signed, error } = await supabaseAdmin.storage.from('order-deliveries').createSignedUrl(order.draft_file_path, 3600);
  if (error || !signed) throw new Error('Could not load the draft preview.');
  return { url: signed.signedUrl, svg: await svgPreview(supabaseAdmin, order.draft_file_path) };
});

export async function requireAdmin(context: { supabase: any; userId: string }) {
  const { data: admin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!admin) throw new Error('Forbidden');
}

export const listOrders = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context);
  const { data, error } = await context.supabase.from('orders').select('id, access_token, product_name, customer_name, customer_email, customer_whatsapp, total_pkr, payment_status, order_status, final_file_name, is_free, brief, product_slug, draft_file_name, draft_file_path, draft_prompt, admin_note, client_change_request, revision_count, generation_state, generation_error, generation_count, google_review_clicked, google_review_done, private_feedback, created_at').order('created_at', { ascending: false });
  if (error) throw new Error('Could not load orders.');
  return data;
});

export const updateOrderStatus = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => orderStatusSchema.parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  if(['Delivered','First Draft Ready for Client Review','Draft Ready for Admin Review'].includes(data.orderStatus)) throw new Error('Use draft approval or delivery actions instead.');
  const { error } = await context.supabase.from('orders').update({ order_status: data.orderStatus }).eq('id', data.id);
  if (error) throw new Error('Could not update the order.');
  return { ok: true };
});

export const attachDelivery = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid(), path: z.string().max(250), name: z.string().trim().min(1).max(150) }).parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  if (!data.path.startsWith(`${data.id}/`) || data.path.includes('..')) throw new Error('Invalid delivery file.');
  const { data: files, error: fileError } = await context.supabase.storage.from('order-deliveries').list(data.id);
  if (fileError || !files?.some(f => `${data.id}/${f.name}` === data.path)) throw new Error('Upload the final file first.');
  const { error } = await context.supabase.from('orders').update({ final_file_path: data.path, final_file_name: data.name, downloaded_at: null, order_status: 'First Draft Ready for Client Review', draft_file_path:data.path, draft_file_name:data.name, draft_bundle_path:data.path, draft_bundle_name:data.name }).eq('id', data.id);
  if (error) throw new Error('Could not attach the final file.');
  const { data: latestDraft } = await context.supabase.from('order_drafts').select('version').eq('order_id', data.id).order('version', { ascending: false }).limit(1).maybeSingle();
  const { error: draftInsertError } = await context.supabase.from('order_drafts').insert({ order_id: data.id, version: (latestDraft?.version ?? 0) + 1, file_path: data.path, file_name: data.name, prompt: 'Manual backup upload' });
  if (draftInsertError) throw new Error('The file was uploaded, but could not be added as a selectable draft.');
  return { ok: true };
});


/** Manual backup upload, done server-side with the service role so
 *  browser storage permissions can never block the admin. */
export const uploadManualDraft = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator(v => z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(150), base64: z.string().min(1).max(14_000_000) }).parse(v))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const ext = data.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['png','jpg','jpeg','zip','pdf','svg'].includes(ext)) throw new Error('Choose a PNG, JPG, ZIP, PDF or SVG file.');
    const bytes = Uint8Array.from(atob(data.base64), c => c.charCodeAt(0));
    if (bytes.length > 10 * 1024 * 1024) throw new Error('File is larger than 10 MB.');
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const path = `${data.id}/manual-${crypto.randomUUID()}.${ext}`;
    const contentType = ext === 'svg' ? 'image/svg+xml' : ext === 'pdf' ? 'application/pdf' : ext === 'zip' ? 'application/zip' : ext === 'png' ? 'image/png' : 'image/jpeg';
    const { error: upError } = await supabaseAdmin.storage.from('order-deliveries').upload(path, bytes, { contentType, upsert: true });
    if (upError) throw new Error(`Upload failed: ${upError.message}`);
    const { error } = await supabaseAdmin.from('orders').update({ final_file_path: path, final_file_name: data.name, downloaded_at: null, order_status: 'First Draft Ready for Client Review', draft_file_path: path, draft_file_name: data.name, draft_bundle_path: path, draft_bundle_name: data.name, generation_state: 'complete', generation_error: null }).eq('id', data.id);
    if (error) throw new Error(`Could not attach file: ${error.message}`);
    const { data: latestDraft } = await supabaseAdmin.from('order_drafts').select('version').eq('order_id', data.id).order('version', { ascending: false }).limit(1).maybeSingle();
    const { error: draftError } = await supabaseAdmin.from('order_drafts').insert({ order_id: data.id, version: (latestDraft?.version ?? 0) + 1, file_path: path, file_name: data.name, prompt: 'Manual backup upload' });
    if (draftError) throw new Error(`File uploaded but not added as draft: ${draftError.message}`);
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

export const listOrderDrafts = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { data: rows, error } = await context.supabase.from('order_drafts').select('id, version, file_name').eq('order_id', data.id).order('version', { ascending: true }).order('file_name', { ascending: true });
  if (error) throw new Error('Could not load draft versions.');
  const latest = Math.max(0, ...(rows ?? []).map(r => r.version));
  return (rows ?? []).filter(r => r.version === latest).map(row => ({ id: row.id, version: row.version, fileName: row.file_name }));
});

export const getDraftVersionUrl = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { data: draft } = await context.supabase.from('order_drafts').select('file_path').eq('id', data.id).maybeSingle();
  if (!draft?.file_path) throw new Error('No draft file yet.');
  const { data: signed, error } = await context.supabase.storage.from('order-deliveries').createSignedUrl(draft.file_path, 3600);
  if (error || !signed) throw new Error('Could not load the draft preview.');
  return { url: signed.signedUrl, svg: await svgPreview(context.supabase, draft.file_path) };
});

/** APPROVE & SEND TO CLIENT — only the selected draft is shown to the client. */
export const approveAndSendDraft = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid(), draftId: z.string().uuid().optional() }).parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { data: order } = await context.supabase.from('orders').select('id, order_status, draft_file_path, draft_file_name, draft_bundle_path, draft_bundle_name, customer_name, customer_email, product_name, product_slug, access_token').eq('id', data.id).maybeSingle();
  if (!order) throw new Error('Order not found.');
  if (order.order_status !== 'Draft Ready for Admin Review' || !order.draft_file_path) throw new Error('This order has no draft waiting for review.');
  const { data: draftRows, error: draftError } = await context.supabase.from('order_drafts').select('id, version, file_name, file_path').eq('order_id', data.id).order('version', { ascending: true });
  if (draftError) throw new Error('Could not load draft versions.');
  const drafts: DraftChoice[] = (draftRows ?? []).map(row => ({ id: row.id, version: row.version, fileName: row.file_name }));
  const selected = assertSelectedDraft(drafts, data.draftId ?? null);
  const selectedRow = draftRows?.find(row => row.id === selected.id);
  if (!selectedRow) throw new Error('That draft could not be found.');
  const draftPath = selectedRow.file_path;
  const draftName = selectedRow.file_name;
  // The download bundle sits next to the draft file: <stem>-files-v<round>.zip
  // for images, and the PDF itself for audits. Derive it from the draft path
  // so it works for every product and every concept, not just logos.
  let bundlePath = draftPath;
  if (draftPath.endsWith('.pdf')) {
    bundlePath = draftPath;
  } else {
    const bundleMatch = /^(.*)-v(\d+)\.(png|jpg|jpeg|svg)$/.exec(draftPath);
    bundlePath = bundleMatch?.[1] && bundleMatch[2] ? `${bundleMatch[1]}-files-v${bundleMatch[2]}.zip` : order.draft_bundle_path || draftPath;
  }
  const bundleName = bundlePath.split('/').pop() || draftName;
  const { error } = await context.supabase.from('orders').update({ draft_file_path: draftPath, draft_file_name: draftName, draft_bundle_path: bundlePath, draft_bundle_name: bundleName, order_status: 'First Draft Ready for Client Review' }).eq('id', order.id);
  if (error) throw new Error('Could not approve the draft.');
  const { draftReadyEmail } = await import('./email.server');
  await trySendEmail({ to: order.customer_email, ...draftReadyEmail({ name: order.customer_name, productName: order.product_name, productSlug: order.product_slug, token: order.access_token }) });
  return { ok: true };
});

/** NEEDS WORK / IMPROVE IT — regenerates the draft with a note and/or edited prompt. */
export const regenerateDraft = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => regenerateSchema.parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { data: order, error: orderError } = await context.supabase.from('orders').select('generation_count').eq('id', data.id).maybeSingle();
  if (orderError || !order) throw new Error('Order not found.');
  // Admin regeneration is studio-controlled, never blocked by the
  // client round cap. The counter is reset on save below.
  const { data: draftRows, error: draftError } = await context.supabase.from('order_drafts').select('id, version, file_name, prompt').eq('order_id', data.id).order('version', { ascending: true });
  if (draftError) throw new Error('Could not load draft versions.');
  const drafts: DraftChoice[] = (draftRows ?? []).map(row => ({ id: row.id, version: row.version, fileName: row.file_name }));
  const selected = assertSelectedDraft(drafts, data.draftId ?? null);
  const selectedPrompt = draftRows?.find(row => row.id === selected.id)?.prompt ?? null;
  const { error } = await context.supabase.from('orders').update({ admin_note: data.note, draft_prompt: data.prompt?.trim() || selectedPrompt, order_status: 'Needs Work', generation_state: 'idle', generation_lease_until: null, generation_count: Math.min(order.generation_count, 1) }).eq('id', data.id);
  if(error)throw new Error('Could not save regeneration request.');
  const { data: orderForEmail } = await context.supabase.from('orders').select('customer_name, customer_email, product_name, access_token').eq('id', data.id).maybeSingle();
  if (orderForEmail) {
    const { revisionRequestedEmail } = await import('./email.server');
    await trySendEmail({ to: orderForEmail.customer_email, ...revisionRequestedEmail({ name: orderForEmail.customer_name, productName: orderForEmail.product_name, token: orderForEmail.access_token }) });
  }
  return {ok:true};
});

/** Ask Client for More Details — sends the order back to the brief step with a note. */
export const askClientDetails = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => askDetailsSchema.parse(v)).handler(async ({ data, context }) => {
  await requireAdmin(context);
  const { error } = await context.supabase.from('orders').update({ admin_note: data.note, order_status: 'Client Confirmed', generation_state:'idle' }).eq('id', data.id);
  if (error) throw new Error('Could not send the request.');
  return { ok: true };
});

export const trackGoogleReview=createServerFn({method:'POST'}).inputValidator(v=>tokenSchema.extend({done:z.boolean().default(false)}).parse(v)).handler(async({data})=>{
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data:order}=await supabaseAdmin.from('orders').select('id,order_status,client_approved_at,downloaded_at').eq('access_token',data.token).maybeSingle();
 if(!order||!reviewIsAllowed(order.order_status,Boolean(order.client_approved_at),Boolean(order.downloaded_at)))throw new Error('Complete your project first.');
 const {error}=await supabaseAdmin.from('orders').update(data.done?{google_review_done:true}:{google_review_clicked:true,google_review_clicked_at:new Date().toISOString()}).eq('id',order.id);
 if(error)throw new Error('Could not save review progress.');return {ok:true};
});
export const sendPrivateFeedback=createServerFn({method:'POST'}).inputValidator(v=>changeRequestSchema.parse(v)).handler(async({data})=>{
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 const {data:order}=await supabaseAdmin.from('orders').select('id,client_approved_at').eq('access_token',data.token).maybeSingle();
 if(!order?.client_approved_at)throw new Error('Approve your project first.');
 const {error}=await supabaseAdmin.from('orders').update({private_feedback:data.comment}).eq('id',order.id);if(error)throw new Error('Could not save feedback.');return {ok:true};
});
