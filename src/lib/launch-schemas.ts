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
  'Subscription Active',
  'Subscription Cancelled',
  // Legacy statuses kept so older orders still load in the admin dashboard.
  'Free Order',
  'New',
  'In progress',
] as const;
export type OrderStatus = (typeof orderStatuses)[number];
export const orderStatusSchema = z.object({ id: z.string().uuid(), orderStatus: z.enum(orderStatuses) });

const req = (label: string) => z.string().trim().min(1, `${label} is required`).max(500);
const opt = z.string().trim().max(1000).optional().default('');

/** Colour palette offered in every product brief that asks for colours. */
export const COLOUR_OPTIONS = [
  { name: 'Navy', hex: '#0f2a43' },
  { name: 'Teal', hex: '#0e7c7b' },
  { name: 'Mint', hex: '#2ec4b6' },
  { name: 'Blue', hex: '#001dfa' },
  { name: 'Gold', hex: '#f2b705' },
  { name: 'Orange', hex: '#f4842c' },
  { name: 'Red', hex: '#c0392b' },
  { name: 'Pink', hex: '#e75480' },
  { name: 'Purple', hex: '#6c4fd8' },
  { name: 'Green', hex: '#2e7d32' },
  { name: 'Black', hex: '#111111' },
  { name: 'White', hex: '#ffffff' },
] as const;
export const MAX_COLOURS = 5;

/** Split a stored colours value ("#001dfa, #f2b705") into its colours. */
export function parseColours(value: string | string[] | undefined | null): string[] {
  const raw = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const colour = item.trim();
    if (colour && !seen.has(colour.toLowerCase())) {
      seen.add(colour.toLowerCase());
      out.push(colour);
    }
  }
  return out;
}

export function isValidColour(value: string): boolean {
  return /^#[0-9a-fA-F]{3}$/.test(value) || /^#[0-9a-fA-F]{6}$/.test(value) || COLOUR_OPTIONS.some((c) => c.name.toLowerCase() === value.toLowerCase());
}

/**
 * Colours, stored as one comma-separated string in the brief (so existing
 * orders and the string-valued brief record keep working) but validated as
 * a multi-select: at least 1 colour, up to MAX_COLOURS, each a valid hex
 * code or a named palette colour. Accepts a string or an array on input.
 */
export const coloursSchema = z
  .union([z.string(), z.array(z.string())])
  .transform((v) => parseColours(v).join(', '))
  .refine((v) => parseColours(v).length >= 1, 'Choose at least one colour')
  .refine((v) => parseColours(v).length <= MAX_COLOURS, `Choose up to ${MAX_COLOURS} colours`)
  .refine((v) => parseColours(v).every(isValidColour), 'Each colour must be a hex code like #001dfa, or a named colour from the palette');

export const logoBriefSchema = z.object({
  businessName: req('Business name'),
  tagline: opt,
  industry: req('Industry'),
  colours: coloursSchema,
  style: z.enum(['modern', 'minimal', 'luxury', 'playful', 'bold']),
  usage: req('Where the logo will be used'),
  logoText: opt,
});

export const instagramBriefSchema = z.object({
  businessName: req('Brand / business name'),
  headline: req('Headline / main text'),
  caption: req('Caption / offer'),
  cta: opt,
  colours: coloursSchema,
  size: z.enum(['square', 'story']),
  dateNeeded: z.string().trim().max(50).optional().default(''),
});

export const facebookBriefSchema = z.object({
  businessName: req('Business name'),
  headline: req('Headline text'),
  subtext: opt,
  colours: coloursSchema,
});

export const auditBriefSchema = z.object({
  url: z.string().trim().url('Please enter a valid website or app URL').max(300),
  appStoreUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  auditArea: req('Audit areas'),
  specificUrl: z.union([z.literal(''), z.string().url()]).optional().default(''),
  reason: req('Reason for audit'),
  userFlow: req('Main user flow'),
  visitors: req('Visitors / users'),
  mainGoal: req('Main goal'),
  problems: opt,
  targetUsers: z.string().trim().max(300).optional().default(''),
}).superRefine((v, ctx) => { if(v.auditArea.includes('Specific page') && !v.specificUrl) ctx.addIssue({code:z.ZodIssueCode.custom,path:['specificUrl'],message:'Which page URL is required'}); });


/** Paid kit brief, same Step 2 form pattern as free launch products. */
export const kitBriefSchema = z.object({
  businessName: req('Business / brand name'),
  headline: req('Main headline / theme'),
  caption: req('What should the designs say or include?'),
  industry: req('Industry'),
  audience: req('Who is this for?'),
  colours: coloursSchema,
  style: z.enum(['modern', 'minimal', 'luxury', 'playful', 'bold']),
  quantity: req('How many templates / items in total?'),
  kinds: req('Which kinds? e.g. posts, stories, covers, mockups'),
  cta: opt,
  notes: opt,
});

export const briefSchemas = {
  'logo-design': logoBriefSchema,
  'instagram-post': instagramBriefSchema,
  'facebook-banner': facebookBriefSchema,
  'ui-ux-audit': auditBriefSchema,
  'feed-starter-pack': kitBriefSchema,
  'brand-book-kit': kitBriefSchema,
  'packaging-mockups': kitBriefSchema,
  'ledger-dashboard-kit': kitBriefSchema,
  'story-highlight-covers': kitBriefSchema,
} as const;
export type BriefSlug = keyof typeof briefSchemas;

export interface BriefField {
  key: string;
  label: string;
  required: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  textarea?: boolean;
  type?: 'url' | 'date' | 'colour';
  choices?: string[];
}

const KIT_FIELDS: BriefField[] = [
 {key:'businessName',label:'Business / brand name',required:true},
 {key:'headline',label:'Main headline / theme',required:true},
 {key:'caption',label:'What should the designs say or include?',required:true,textarea:true},
 {key:'industry',label:'Industry',required:true,options:['Food','Fashion','Beauty','Tech','Education','Health','Real Estate','Retail','Services','Other'].map(value=>({value,label:value}))},
 {key:'audience',label:'Who is this for?',required:true},
 {key:'colours',label:'Colours - choose up to 5',required:true,type:'colour'},
 {key:'style',label:'Style',required:true,options:['modern','minimal','luxury','playful','bold'].map(value=>({value,label:value[0]?.toUpperCase()+value.slice(1)}))},
 {key:'quantity',label:'How many templates / items in total?',required:true,placeholder:'e.g. 60'},
 {key:'kinds',label:'Which kinds?',required:true,placeholder:'e.g. posts, stories, covers'},
 {key:'cta',label:'Call to action text',required:false},
 {key:'notes',label:'Anything else we must know?',required:false,textarea:true}];

/** Step 2 project-details fields, rendered per product on the order page. */
export const briefFields: Record<BriefSlug, BriefField[]> = {
 'logo-design': [
 {key:'businessName',label:'Business name',required:true},
 {key:'tagline',label:'Tagline',required:false},
 {key:'industry',label:'Industry',required:true,options:['Food','Fashion','Beauty','Tech','Education','Health','Real Estate','Retail','Services','Other'].map(value=>({value,label:value}))},
 {key:'colours',label:'Colours — choose up to 5',required:true,type:'colour'},
 {key:'style',label:'Style',required:true,options:['modern','minimal','luxury','playful','bold'].map(value=>({value,label:value[0]?.toUpperCase()+value.slice(1)}))},
 {key:'usage',label:'Where will the logo be used?',required:true,choices:['Website','Instagram/Facebook','Shop sign','Print','Packaging','Other']},
 {key:'logoText',label:'Text to include in the logo',required:false}],
 'instagram-post': [
 {key:'businessName',label:'Brand / business name',required:true},
 {key:'headline',label:'Headline / main text',required:true},
 {key:'caption',label:'Caption / offer',required:true,textarea:true},
 {key:'colours',label:'Colours — choose up to 5',required:true,type:'colour'},
 {key:'size',label:'Size',required:true,options:[{value:'square',label:'1080×1080 Square'},{value:'story',label:'1080×1920 Story'}]},
 {key:'dateNeeded',label:'Date needed',required:false,type:'date'},
 {key:'cta',label:'Call to action text',required:false}],
 'facebook-banner': [
 {key:'businessName',label:'Business name',required:true},
 {key:'headline',label:'Headline text',required:true},
 {key:'subtext',label:'Subtext / tagline',required:false},
 {key:'colours',label:'Colours — choose up to 5',required:true,type:'colour'}],
 'ui-ux-audit': [
 {key:'url',label:'Website / App URL',required:true,type:'url',placeholder:'https://'},
 {key:'appStoreUrl',label:'App store link',required:false,type:'url'},
 {key:'auditArea',label:'What should be audited?',required:true,choices:['Homepage','Product page','Checkout','Mobile view','Full site','Specific page']},
 {key:'specificUrl',label:'Which page URL?',required:true,type:'url'},
 {key:'mainGoal',label:'Main goal',required:true,options:['More sales','More signups','Easier navigation','Faster site','Better look','Other'].map(value=>({value,label:value}))},
 {key:'reason',label:'Reason for audit',required:true,textarea:true},
 {key:'userFlow',label:'Main user flow to check',required:true,textarea:true,placeholder:'Visitor lands on homepage, browses products, adds to cart, checks out'},
 {key:'visitors',label:'Who are your visitors / users?',required:true},
 {key:'problems',label:'Problems you already noticed',required:false,textarea:true},
 {key:'targetUsers',label:'Target users / customers',required:false}],
 'feed-starter-pack': KIT_FIELDS,
 'brand-book-kit': KIT_FIELDS,
 'packaging-mockups': KIT_FIELDS,
 'ledger-dashboard-kit': KIT_FIELDS,
 'story-highlight-covers': KIT_FIELDS,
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
  draftId: z.string().uuid().optional(),
});

export const askDetailsSchema = z.object({
  id: z.string().uuid(),
  note: z.string().trim().min(1, 'Please write what you need from the client').max(2000),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email').max(255).transform(value => value.toLowerCase()),
  whatsapp: z.string().trim().max(20).optional().default(''),
  topic: z.string().trim().max(100).optional().default(''),
  message: z.string().trim().min(1, 'Please write your message').max(2000),
});

export const selectDraftSchema = z.object({
  id: z.string().uuid(),
  draftId: z.string().uuid(),
});

/** Clients get at most 2 rounds of changes on a draft. */
export const MAX_REVISIONS = 2;
export function canRequestChanges(revisionCount: number): boolean {
  return revisionCount < MAX_REVISIONS;
}