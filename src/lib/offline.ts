// Small IndexedDB store so the Qur'an keeps working without internet.
const DB = "li-offline";
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function idbGet<T = any>(k: string): Promise<T | undefined> {
  const db = await open();
  return new Promise((res, rej) => { const q = db.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
}
export async function idbSet(k: string, v: unknown): Promise<void> {
  const db = await open();
  return new Promise((res, rej) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}

/** Saved copy first (the Qur'an text never changes), otherwise the internet, and the result is saved for next time. */
export async function cachedJson(url: string): Promise<any> {
  try { const c = await idbGet(url); if (c) return c; } catch { /* no IndexedDB */ }
  const r = await fetch(url);
  if (!r.ok) throw new Error("network");
  const j = await r.json();
  idbSet(url, j).catch(() => {});
  return j;
}

const BASE = "https://api.alquran.cloud/v1";
export const EDITIONS = ["quran-uthmani", "en.transliteration", "en.sahih"];
export const OFFLINE_FLAG = "quran-offline-complete";

/** Saves the whole Qur'an (all 114 surahs in 3 editions) on the phone. */
export async function downloadQuran(onProgress: (done: number, total: number) => void): Promise<void> {
  const total = 114 * EDITIONS.length + 1;
  let done = 0;
  await cachedJson(`${BASE}/surah`); onProgress(++done, total);
  for (let n = 1; n <= 114; n++) {
    await Promise.all(EDITIONS.map(async (e) => {
      for (let attempt = 0; ; attempt++) {
        try { await cachedJson(`${BASE}/surah/${n}/${e}`); break; } catch (err) { if (attempt >= 3) throw err; await new Promise((r) => setTimeout(r, 1200 * (attempt + 1))); }
      }
      onProgress(++done, total);
    }));
  }
  await idbSet(OFFLINE_FLAG, Date.now());
}
