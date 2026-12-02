export interface DraftChoice {
  id: string;
  version: number;
  fileName: string;
}

export const SELECT_DRAFT_FIRST = 'Select one draft first.';

export function toggleDraftSelection(currentId: string | null, clickedId: string): string | null {
  return currentId === clickedId ? null : clickedId;
}

export function requireSelectedDraft(drafts: DraftChoice[], selectedId: string | null): DraftChoice | null {
  if (!selectedId) return null;
  return drafts.find(draft => draft.id === selectedId) ?? null;
}