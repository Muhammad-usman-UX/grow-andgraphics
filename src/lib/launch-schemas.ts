import { z } from 'zod';
export const freeOrderSchema = z.object({
  slug: z.enum(['logo-design', 'instagram-post', 'facebook-banner', 'ui-ux-audit']),
  name: z.string().trim().min(2, 'Please enter your full name').max(100),
  email: z.string().trim().email().max(255).transform(v => v.toLowerCase()),
  whatsapp: z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,18}$/, 'Please enter a valid WhatsApp number').max(20).transform(v => v.replace(/[^0-9]/g, '')),
});
export const tokenSchema = z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) });
export const reviewSchema = tokenSchema.extend({ rating: z.number().int().min(1).max(5), name: z.string().trim().min(2).max(100), comment: z.string().trim().min(1).max(2000) });
export const orderStatusSchema = z.object({ id: z.string().uuid(), orderStatus: z.enum(['Free Order', 'New', 'In progress', 'Delivered', 'Cancelled']) });