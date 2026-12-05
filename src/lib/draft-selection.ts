export interface DraftChoice {
  id: string;
  version: number;
  fileName: string;
}

export const SELECT_DRAFT_FIRST = 'Select one draft first.';

export const LOGO_CONCEPT_DIRECTIONS = [
  'a distinctive typography-led wordmark',
  'a clear symbol paired with a wordmark',
  'a compact badge or emblem',
  'a memorable monogram or abstract mark',
] as const;

export function buildLogoConceptPrompt(basePrompt: string, conceptNumber: number): string {
  const direction = LOGO_CONCEPT_DIRECTIONS[conceptNumber - 1];
  if (!direction) throw new RangeError('Logo concept number must be from 1 to 4.');
  return `${basePrompt}\nCreate exactly one standalone logo concept: ${direction}. Show one logo only, not a grid, contact sheet, or alternate versions. Keep the background transparent.`;
}

export function logoConceptNumberFromFileName(fileName: string): number | null {
  const match = /logo-design-concept-(\d+)-/.exec(fileName);
  if (!match?.[1]) return null;
  const conceptNumber = Number(match[1]);
  return Number.isInteger(conceptNumber) && conceptNumber >= 1 && conceptNumber <= 4
    ? conceptNumber
    : null;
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