import { z } from 'zod';

export const freeOrderSchema = z.object({
  slug: z.enum(['logo-design', 'instagram-post', 'facebook-banner', 'ui-ux-audit']),
  name: z.string().trim().min(2, 'Please enter your full name').max(100),
  email: z.string().trim().email().max(255).transform(v => v.toLowerCase()),
  whatsapp: z.string().trim().regex(/^\+?[0-9][0-9\s-]{6,18}$/, 'Please enter a valid WhatsApp number').max(20).transform(v => v.replace(/[^0-9]/g, '')),
});

export const tokenSchema = z.object({ token: z.string().regex(/^[a-f0-9]{48}$/) });

export const reviewSchema = tokenSchema.extend({
  rating: z.number().int().min(1).max(5),
  name: z.string().trim().min(2).max(100),
  comment: z.string().trim().min(1).max(2000),
});

export const orderStatuses = [
  'Client Confirmed',
  'Details Submitted',
  'Draft Ready for Admin Review',
  'Needs Work',
  'First Draft Ready for Client Review',
  'Delivered',
  'Cancelled',
  // Legacy statuses kept so older orders still load in the admin dashboard.
  'Free Order',
  'New',
  'In progress',
] as const;
export type OrderStatus = (typeof orderStatuses)[number];
export const orderStatusSchema = z.object({ id: z.string().uuid(), orderStatus: z.enum(orderStatuses) });

const req = (label: string) => z.string().trim().min(1, `${label} is required`).max(500);
const opt = z.string().trim().max(1000).optional().default('');

export const logoBriefSchema = z.object({
  businessName: req('Business name'),
  tagline: opt,
  industry: req('Industry'),
  colours: req('Colours you like'),
  style: z.enum(['modern', 'minimal', 'luxury', 'playful']),
  usage: req('Where the logo will be used'),
});

export const instagramBriefSchema = z.object({
  headline: req('Headline / main text'),
  caption: req('Caption / offer'),
  colours: req('Colours'),
  size: z.enum(['square', 'story']),
  dateNeeded: z.string().trim().max(50).optional().default(''),
});

export const facebookBriefSchema = z.object({
  businessName: req('Business name'),
  headline: req('Headline text'),
  colours: req('Colours'),
});

export const auditBriefSchema = z.object({
  url: z.string().trim().url('Please enter a valid website or app URL').max(300),
  auditArea: z.enum(['Homepage', 'Checkout', 'Mobile', 'Full site']),
  mainGoal: req('Main goal'),
  problems: opt,
  targetUsers: z.string().trim().max(300).optional().default(''),
});

export const briefSchemas = {
  'logo-design': logoBriefSchema,
  'instagram-post': instagramBriefSchema,
  'facebook-banner': facebookBriefSchema,
  'ui-ux-audit': auditBriefSchema,
} as const;
export type BriefSlug = keyof typeof briefSchemas;

export interface BriefField {
  key: string;
  label: string;
  required: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  textarea?: boolean;
}

/** Step 2 project-details fields, rendered per product on the order page. */
export const briefFields: Record<BriefSlug, BriefField[]> = {
  'logo-design': [
    { key: 'businessName', label: 'Business name', required: true },
    { key: 'tagline', label: 'Tagline (optional)', required: false },
    { key: 'industry', label: 'Industry', required: true },
    { key: 'colours', label: 'Colours you like', required: true },
    { key: 'style', label: 'Style', required: true, options: [
      { value: 'modern', label: 'Modern' },
      { value: 'minimal', label: 'Minimal' },
      { value: 'luxury', label: 'Luxury' },
      { value: 'playful', label: 'Playful' },
    ] },
    { key: 'usage', label: 'Where will the logo be used?', required: true, placeholder: 'Website, social media, packaging…' },
  ],
  'instagram-post': [
    { key: 'headline', label: 'Headline / main text', required: true },
    { key: 'caption', label: 'Caption / offer', required: true },
    { key: 'colours', label: 'Colours', required: true },
    { key: 'size', label: 'Size', required: true, options: [
      { value: 'square', label: '1080×1080 (post)' },
      { value: 'story', label: '1080×1920 (story)' },
    ] },
    { key: 'dateNeeded', label: 'Date needed (optional)', required: false },
  ],
  'facebook-banner': [
    { key: 'businessName', label: 'Business name', required: true },
    { key: 'headline', label: 'Headline text', required: true },
    { key: 'colours', label: 'Colours', required: true },
  ],
  'ui-ux-audit': [
    { key: 'url', label: 'Website or app URL', required: true, placeholder: 'https://' },
    { key: 'auditArea', label: 'What should we audit?', required: true, options: [
      { value: 'Homepage', label: 'Homepage' },
      { value: 'Checkout', label: 'Checkout' },
      { value: 'Mobile', label: 'Mobile' },
      { value: 'Full site', label: 'Full site' },
    ] },
    { key: 'mainGoal', label: 'Main goal', required: true, placeholder: 'More sales, fewer drop-offs…' },
    { key: 'problems', label: 'Problems you have noticed (optional)', required: false, textarea: true },
  ],
};

export const submitBriefSchema = tokenSchema.extend({
  slug: z.enum(['logo-design', 'instagram-post', 'facebook-banner', 'ui-ux-audit']),
  brief: z.record(z.string(), z.string()),
  referenceFilePath: z.string().max(250).optional(),
});

export const changeRequestSchema = tokenSchema.extend({
  comment: z.string().trim().min(1, 'Please tell us what to change').max(2000),
});

export const regenerateSchema = z.object({
  id: z.string().uuid(),
  note: z.string().trim().min(1, 'Please write a short note').max(2000),
  prompt: z.string().trim().max(4000).optional(),
});

export const askDetailsSchema = z.object({
  id: z.string().uuid(),
  note: z.string().trim().min(1, 'Please write what you need from the client').max(2000),
});

/** Clients get at most 2 rounds of changes on a draft. */
export const MAX_REVISIONS = 2;
export function canRequestChanges(revisionCount: number): boolean {
  return revisionCount < MAX_REVISIONS;
}
