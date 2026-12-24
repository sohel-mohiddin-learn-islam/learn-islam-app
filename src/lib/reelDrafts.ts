import { idbGet, idbSet } from "@/lib/offline";

// Reel drafts live on the phone (IndexedDB) because a video file is too big for localStorage.
export type ReelDraft = {
  id: string;
  savedAt: number;
  file: Blob;
  fileName: string;
  thumb: Blob | null;
  form: Record<string, any>;
};

const key = (uid: string) => `reel-drafts-${uid}`;
export const MAX_DRAFTS = 5;

export async function listDrafts(uid: string): Promise<ReelDraft[]> {
  try {
    const d = await idbGet<ReelDraft[]>(key(uid));
    return Array.isArray(d) ? d.sort((a, b) => b.savedAt - a.savedAt) : [];
  } catch {
    return [];
  }
}

/** Saves (or replaces, if the id already exists). Returns false when the 5-draft limit is reached. */
export async function saveDraft(uid: string, d: ReelDraft): Promise<boolean> {
  const all = await listDrafts(uid);
  const rest = all.filter((x) => x.id !== d.id);
  if (rest.length >= MAX_DRAFTS) return false;
  await idbSet(key(uid), [d, ...rest]);
  return true;
}

export async function deleteDraft(uid: string, id: string): Promise<void> {
  const all = await listDrafts(uid);
  await idbSet(key(uid), all.filter((x) => x.id !== id));
}
