import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const VERIFICATION_REVIEW_COMMENT = 'Verification review, please keep hidden.';
export const getApprovedReviews = createServerFn({ method: 'GET' }).handler(async () => {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('Reviews are unavailable.');
  const client = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) h.delete('Authorization'); h.set('apikey', key); return fetch(input, { ...init, headers: h }); } } });
  const { data, error } = await client.from('reviews').select('id, product_slug, product_name, rating, name, comment').eq('approved', true).neq('comment', VERIFICATION_REVIEW_COMMENT).order('created_at', { ascending: false });
  if (error) throw new Error('Could not load reviews.');
  return data;
});
export const listReviews = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!admin) throw new Error('Forbidden');
  const { data, error } = await context.supabase.from('reviews').select('id, product_name, rating, name, comment, approved').neq('comment', VERIFICATION_REVIEW_COMMENT).order('created_at', { ascending: false });
  if (error) throw new Error('Could not load reviews.');
  return data;
});
export const moderateReview = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(v => z.object({ id: z.string().uuid(), approved: z.boolean() }).parse(v)).handler(async ({ data, context }) => {
  const { data: admin } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
  if (!admin) throw new Error('Forbidden');
  const { error } = await context.supabase.from('reviews').update({ approved: data.approved }).eq('id', data.id);
  if (error) throw new Error('Could not update the review.');
  return { ok: true };
});
