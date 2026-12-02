import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { requireAdmin } from './orders.functions';
import { contactMessageSchema } from './launch-schemas';

export const submitContactMessage = createServerFn({ method: 'POST' })
  .inputValidator(value => contactMessageSchema.parse(value))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { error } = await supabaseAdmin.from('contact_messages').insert({
      name: data.name,
      email: data.email,
      whatsapp: data.whatsapp || null,
      topic: data.topic || null,
      message: data.message,
    });
    if (error) throw new Error('Could not send your message. Please try again.');

    let emailSent = false;
    try {
      const { ADMIN_EMAIL, contactMessageEmail, sendEmail } = await import('./email.server');
      const result = await sendEmail({ to: ADMIN_EMAIL, ...contactMessageEmail(data) });
      emailSent = result.sent;
    } catch {
      // The message is safely saved even if outbound email is paused.
    }
    return { ok: true, emailSent };
  });

export const listMessages = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { data, error } = await context.supabase
      .from('contact_messages')
      .select('id, name, email, whatsapp, topic, message, read, created_at')
      .order('created_at', { ascending: false });
    if (error) throw new Error('Could not load messages.');
    return data;
  });

export const markMessageRead = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(value => z.object({ id: z.string().uuid() }).parse(value))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { error } = await context.supabase.from('contact_messages').update({ read: true }).eq('id', data.id);
    if (error) throw new Error('Could not mark the message as read.');
    return { ok: true };
  });