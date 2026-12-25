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

let staged: { id: string } | null = null, inflight: Promise<OtaResult> | null = null, last = 0;
type OtaResult = "none" | "ready" | "latest" | "busy" | "error" | "web";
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

/** Looks for a newer build and downloads it. Returns a short status for the "Check for updates" button. */
export async function otaCheck(force = false): Promise<OtaResult> {
  if (!native()) return "web";
  if (inflight) return force ? inflight : "busy"; // the button waits for the check that is already running
  if (!force && Date.now() - last < 20 * 60_000) return "none";
  last = Date.now();
  inflight = otaRun().finally(() => { inflight = null; });
  return inflight;
}
export const otaReadyToApply = () => !!staged;

async function otaRun(): Promise<OtaResult> {
  try {
    const r = await within(CapacitorHttp.get({ url: `${BASE}ota-latest.json?t=${Date.now()}`, responseType: "text", connectTimeout: 15000, readTimeout: 15000 } as any), 20000);
    const l = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
    if (!l || !Number(l.build) || typeof l.url !== "string" || !l.url.startsWith(BASE)) return "error";
    if (Number(l.build) <= BUILD) return "latest";
    const info = await within(CapApp.getInfo(), 5000);
    if (Number(l.minNative || 0) > (parseInt(info.build) || 0)) return "latest"; // needs a newer APK, not an over-the-air update
    const u = await plugin(), ver = `1.0.${l.build}`;
    const have = ((await within(u.list(), 8000))?.bundles || []).find((b: any) => b.version === ver && b.status !== "error");
    const b = have || (await within(u.download({ url: l.url, version: ver }), 180000));
    await within(u.next({ id: b.id }), 10000);
    staged = { id: b.id };
    return "ready";
  } catch { return "error"; }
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
