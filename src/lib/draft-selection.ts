export interface DraftChoice {
  id: string;
  version: number;
  fileName: string;
}

export const SELECT_DRAFT_FIRST = 'Select one draft first.';

/** Exactly four distinct directions per product, so admin always sees 4 separate drafts. */
export const LOGO_CONCEPT_DIRECTIONS = [
  'a distinctive typography-led wordmark',
  'a clear symbol paired with a wordmark',
  'a compact badge or emblem',
  'a memorable monogram or abstract mark',
] as const;

export const INSTAGRAM_CONCEPT_DIRECTIONS = [
  'a bold headline-led layout with the headline as the largest element',
  'a clean photo-led layout with the headline in a clear panel',
  'a minimal layout with generous empty space and one accent colour',
  'a playful layout with layered shapes and a strong call to action',
] as const;

export const FACEBOOK_CONCEPT_DIRECTIONS = [
  'a bold headline-led wide banner with the headline as the largest element',
  'a clean brand-led banner with the business name prominent on the left',
  'a minimal wide banner with generous empty space and one accent colour',
  'a photo-led wide banner with the headline in a clear panel',
] as const;

export const AUDIT_CONCEPT_DIRECTIONS = [
  'Priority fixes first: lead with the highest-impact issues, in priority order',
  'Visual and design focus: lead with layout, typography, colour and consistency',
  'Navigation and user flow focus: lead with how visitors move through the site',
  'Quick wins first: lead with small changes that can be made quickly',
] as const;

export const CONCEPT_DIRECTIONS = {
  'logo-design': LOGO_CONCEPT_DIRECTIONS,
  'instagram-post': INSTAGRAM_CONCEPT_DIRECTIONS,
  'facebook-banner': FACEBOOK_CONCEPT_DIRECTIONS,
  'ui-ux-audit': AUDIT_CONCEPT_DIRECTIONS,
} as const;
export type ConceptSlug = keyof typeof CONCEPT_DIRECTIONS;


/**
 * Expert design knowledge encoded for every generation.
 * The AI model itself cannot be trained by us, so world-class practice
 * is applied as rules on every draft: graphics, web, social, print
 * and digital standards, plus design psychology.
 */
export const EXPERT_DESIGN_RULES = [
  'Act as a world-class senior designer across graphics, web, social media, print and digital design.',
  'One focal point only. Clear 3-level hierarchy: headline largest, support text second, brand name third.',
  '60-30-10 colour rule. High contrast text, WCAG readable. Colour psychology: navy trust, gold premium, orange action, green growth, red urgency, purple luxury.',
  'Grid alignment, generous whitespace, consistent margins, nothing touching the edge.',
  'Typography: one font family, bold headline, regular support text, letter-spaced brand name. Never stretch or outline text.',
  'Social safe zones: keep key text away from profile picture, buttons and crop edges. Design must read in 2 seconds at phone size.',
  'Print awareness: vector shapes, no thin lines under 1pt, colours that survive CMYK conversion, safe margin for trim.',
  'Web awareness: clear call to action, scannable layout, F-pattern reading order, accessible contrast.',
  'Psychology: Von Restorff effect for the CTA, Gestalt grouping and proximity, rule of thirds composition, faces and arrows point toward the headline.',
  'Never: garbled text, fake letters, watermarks, clutter, more than 3 colours competing, low contrast, centred everything without reason.',
].join(' ');

export const PRODUCT_STANDARDS: Record<string, string> = {
  'logo-design': 'Logo standards: memorable in 3 seconds, works at 16px and on a shop sign, one colour version must work, balanced negative space, no gradients that break in print, timeless not trendy.',
  'instagram-post': 'Instagram standards: thumb-stopping first frame, headline readable at thumbnail size, brand visible, CTA clear, safe margins for profile and buttons.',
  'facebook-banner': 'Facebook banner standards: 1640x624, headline centre-right, bottom-left kept clear for profile picture, readable on mobile crop, brand name prominent.',
  'ui-ux-audit': 'Audit standards: Nielsen heuristics, WCAG accessibility, conversion psychology, mobile first, every issue paired with a concrete fix and priority.',
};

export function buildConceptPrompt(basePrompt: string, slug: string, conceptNumber: number): string {
  const directions = (CONCEPT_DIRECTIONS as Record<string, readonly string[]>)[slug];
  if (!directions) throw new RangeError('That product does not have draft concepts.');
  const direction = directions[conceptNumber - 1];
  if (!direction) throw new RangeError('Concept number must be from 1 to 4.');
  if (slug === 'ui-ux-audit') {
    return `${EXPERT_DESIGN_RULES} ${PRODUCT_STANDARDS[slug] ?? ''}\n${basePrompt}\nDraft ${conceptNumber} of 4 — ${direction}. Title this draft report "Draft ${conceptNumber}". Do not repeat another draft's structure or wording; write this angle only.`;
  }
  return `${EXPERT_DESIGN_RULES} ${PRODUCT_STANDARDS[slug] ?? ''}\n${basePrompt}\nCreate exactly one standalone design: ${direction}. Show one design only, not a grid, contact sheet, or alternate versions.`;
}

/** Kept for existing callers: logo concepts are concept 1-4 of logo-design. */
export function buildLogoConceptPrompt(basePrompt: string, conceptNumber: number): string {
  return buildConceptPrompt(basePrompt, 'logo-design', conceptNumber);
}

export function conceptNumberFromFileName(fileName: string): number | null {
  const match = /(?:concept|draft)-(\d+)-/.exec(fileName);
  if (!match?.[1]) return null;
  const conceptNumber = Number(match[1]);
  return Number.isInteger(conceptNumber) && conceptNumber >= 1 && conceptNumber <= 4
    ? conceptNumber
    : null;
}

/** Kept for existing callers. */
export function logoConceptNumberFromFileName(fileName: string): number | null {
  return conceptNumberFromFileName(fileName);
}

export function toggleDraftSelection(currentId: string | null, clickedId: string): string | null {
  return currentId === clickedId ? null : clickedId;
}

export function requireSelectedDraft(drafts: DraftChoice[], selectedId: string | null): DraftChoice | null {
  if (!selectedId) return null;
  return drafts.find(draft => draft.id === selectedId) ?? null;
}

export function assertSelectedDraft(drafts: DraftChoice[], selectedId: string | null): DraftChoice {
  const selected = requireSelectedDraft(drafts, selectedId);
  if (!selected) throw new Error(SELECT_DRAFT_FIRST);
  return selected;
}
