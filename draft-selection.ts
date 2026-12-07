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

export function buildConceptPrompt(basePrompt: string, slug: string, conceptNumber: number): string {
  const directions = (CONCEPT_DIRECTIONS as Record<string, readonly string[]>)[slug];
  if (!directions) throw new RangeError('That product does not have draft concepts.');
  const direction = directions[conceptNumber - 1];
  if (!direction) throw new RangeError('Concept number must be from 1 to 4.');
  if (slug === 'ui-ux-audit') {
    return `${basePrompt}\nDraft ${conceptNumber} of 4 — ${direction}. Title this draft report "Draft ${conceptNumber}". Do not repeat another draft's structure or wording; write this angle only.`;
  }
  return `${basePrompt}\nCreate exactly one standalone design: ${direction}. Show one design only, not a grid, contact sheet, or alternate versions.`;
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
