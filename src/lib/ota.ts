// Over-the-air updates for the Android app.
// The app always opens from files stored on the phone (so the Qur'an and everything else works offline).
// When the internet is available it quietly downloads a newer copy of the app in the background and
// switches to it the next time the app goes to the background. If the new copy fails to start, the
// updater rolls back to the previous working copy by itself (see OtaReady, which calls notifyAppReady).
import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";

const BASE = "https://github.com/sohel-mohiddin-learn-islam/learn-islam-app/releases/download/apk-latest/";
/** The build number of the code that is running right now (set by the build). 0 on the website. */
export const BUILD = Number(import.meta.env.VITE_BUILD_ID || 0) || 0;
const native = () => Capacitor.isNativePlatform();

let staged: { id: string } | null = null, checkP: Promise<OtaResult> | null = null, last = 0;
type OtaResult = "none" | "ready" | "latest" | "downloading" | "busy" | "error" | "web";
type Phase = "idle" | "checking" | "downloading" | "ready" | "latest" | "error";
export type OtaState = { phase: Phase; pct: number; err: string; note: string; since: number };
let st: OtaState = { phase: "idle", pct: 0, err: "", note: "", since: 0 };
const subs = new Set<(s: OtaState) => void>();
const setSt = (p: Partial<OtaState>) => { st = { ...st, ...p }; subs.forEach((f) => f(st)); };
export const otaState = () => st;
export const otaSubscribe = (f: (s: OtaState) => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** A network step that never answers must not leave the app "checking" forever. */
const within = <T,>(p: Promise<T>, ms: number): Promise<T> => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("timeout")), ms); p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });

/** True when this run is a newer build than the last run, i.e. an update was just installed. */
let justUpdated = 0;
export const otaJustUpdated = () => justUpdated;
function noteUpdate() {
  try {
    const prev = Number(localStorage.getItem("li_last_build") || 0);
    if (BUILD) localStorage.setItem("li_last_build", String(BUILD));
    if (BUILD && prev && BUILD > prev) justUpdated = BUILD;
  } catch { /* ignore */ }
  if (!justUpdated) return;
  const el = document.createElement("div");
  el.textContent = `✅ Successfully updated to build ${justUpdated}`;
  el.style.cssText = "position:fixed;left:16px;right:16px;bottom:96px;z-index:99999;background:#10b981;color:#06251b;font:600 14px sans-serif;text-align:center;padding:12px 14px;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.35)";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}
/** Start the downloaded version right now (the app restarts). */
export async function otaApplyNow(): Promise<boolean> {
  if (!staged) return false;
  try { await (await plugin()).set(staged); return true; } catch { return false; }
}
/** Never swap the app while someone is inside an exam or a live class. */
const busyScreen = () => /\/(exam\/[^/]+\/take|live\/)/.test(location.pathname);

const plugin = async () => (await import("@capgo/capacitor-updater")).CapacitorUpdater as any;

export async function otaReady() {
  if (!native()) return;
  try { await (await plugin()).notifyAppReady(); } catch { /* not available */ }
}

/** Looks for a newer build. The check itself takes a few seconds; the download then continues in the background (see otaState). */
export async function otaCheck(force = false): Promise<OtaResult> {
  if (!native()) return "web";
  if (st.phase === "downloading") return "downloading";
  if (st.phase === "ready" && staged) return "ready";
  if (checkP) return checkP;
  if (!force && Date.now() - last < 20 * 60_000) return "none";
  last = Date.now();
  checkP = lookForUpdate().finally(() => { checkP = null; });
  return checkP;
}

async function lookForUpdate(): Promise<OtaResult> {
  setSt({ phase: "checking", err: "" });
  try {
    const r = await within(CapacitorHttp.get({ url: `${BASE}ota-latest.json?t=${Date.now()}`, responseType: "text", connectTimeout: 15000, readTimeout: 15000 } as any), 20000);
    const l = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
    if (!l || !Number(l.build) || typeof l.url !== "string" || !l.url.startsWith(BASE)) throw new Error("bad");
    if (Number(l.build) <= BUILD) { setSt({ phase: "latest" }); return "latest"; }
    const info = await within(CapApp.getInfo(), 5000);
    if (Number(l.minNative || 0) > (parseInt(info.build) || 0)) { setSt({ phase: "latest" }); return "latest"; } // needs a newer APK, not an over-the-air update
    setSt({ phase: "downloading", pct: 0, note: "", since: Date.now() });
    downloadIt(l).catch(() => {});
    return "downloading";
  } catch {
    setSt({ phase: "error", err: "Could not reach the update server. Check your internet and try again." });
    return "error";
  }
}

const MIRROR = "https://cdn.jsdelivr.net/gh/sohel-mohiddin-learn-islam/learn-islam-app@";
/** One try of the download. Gives up early (so the next source can be tried) if nothing arrives for `idleMs`. */
async function fetchBundle(u: any, url: string, ver: string, idleMs: number) {
  let h: any, stall: any;
  try {
    let lastAt = Date.now(), got = false;
    h = await u.addListener?.("download", (e: any) => { got = true; lastAt = Date.now(); setSt({ pct: Math.max(st.pct, Math.min(99, Math.round(Number(e?.percent) || 0))) }); });
    const dead = new Promise<never>((_, rej) => { stall = setInterval(() => { if ((got && Date.now() - lastAt > 120000) || (!got && Date.now() - lastAt > idleMs) || Date.now() - lastAt > 15 * 60000) rej(new Error("stalled")); }, 5000); });
    return await Promise.race([u.download({ url, version: ver }), dead]);
  } finally { clearInterval(stall); try { h?.remove?.(); } catch { /* ignore */ } }
}

async function downloadIt(l: any) {
  try {
    const u = await plugin(), ver = `1.0.${l.build}`;
    const list = ((await within(u.list(), 8000))?.bundles || []);
    let b = list.find((x: any) => String(x.version).startsWith(ver) && x.status === "success") || list.find((x: any) => x.version === ver && x.status !== "error" && x.status !== "downloading" && x.status !== "pending");
    if (!b) {
      // a fast CDN copy first (the GitHub download host is very slow on some networks), the GitHub release copy second
      const urls: string[] = [];
      if (typeof l.mirror === "string" && l.mirror.startsWith(MIRROR)) urls.push(l.mirror);
      urls.push(l.url);
      let lastErr: any;
      const notes: string[] = [];
      const flush = () => setSt({ note: notes.join("\n") });
      // find out which link this phone can really reach (shown on screen so a stuck update can be understood)
      const probe = async (name: string, url: string) => {
        const t0 = Date.now();
        try {
          const { CapacitorHttp } = await import("@capacitor/core");
          const r = await within(CapacitorHttp.request({ url, method: "GET", headers: { Range: "bytes=0-1023" }, responseType: "blob", connectTimeout: 10000, readTimeout: 10000 } as any), 12000);
          notes.push(`${name}: reachable (HTTP ${r?.status}, ${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        } catch (e: any) { notes.push(`${name}: NOT reachable (${String(e?.message || e).slice(0, 60)})`); }
        flush();
      };
      urls.forEach((u2, i) => { void probe(i === 0 && urls.length > 1 ? "Fast CDN" : "GitHub", u2); });
      for (let i = 0; i < urls.length && !b; i++) {
        try { b = await fetchBundle(u, urls[i], i === 0 ? ver : `${ver}-${i}`, i < urls.length - 1 ? 45000 : 15 * 60000); } catch (e: any) { lastErr = e; notes.push(`Source ${i + 1} failed: ${String(e?.message || e).slice(0, 80)}`); flush(); setSt({ pct: 0 }); }
      }
      if (!b) throw lastErr || new Error("failed");
    }
    await within(u.next({ id: b.id }), 10000);
    staged = { id: b.id };
    setSt({ phase: "ready", pct: 100 });
  } catch (e) {
    setSt({ phase: "error", err: `The download stopped (${String((e as any)?.message || "slow internet").slice(0, 80)}). Tap “Check for updates” to try again, or download the full app below.` });
  }
}

export function initOta() {
  if (!native()) return;
  noteUpdate();
  setTimeout(() => { otaCheck().catch(() => {}); }, 8000);
  CapApp.addListener("appStateChange", async (s) => {
    if (s.isActive) { otaCheck().catch(() => {}); return; }
    if (staged && !busyScreen()) { try { await (await plugin()).set(staged); } catch { /* the next normal start will use it */ } }
  });
}
