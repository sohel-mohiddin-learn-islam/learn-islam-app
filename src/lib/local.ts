import { useEffect, useState } from "react";
/** Small helpers for data kept on the phone (localStorage). Keys starting with "li_" are included in the cloud backup. */
export const lread = <T,>(k: string, fb: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
export const lwrite = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
export function useLocal<T>(key: string, fb: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(() => lread(key, fb));
  useEffect(() => { lwrite(key, v); }, [key, v]);
  return [v, setV];
}
