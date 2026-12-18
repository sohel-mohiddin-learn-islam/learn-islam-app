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

let staged: { id: string } | null = null, checking = false, last = 0;
/** Never swap the app while someone is inside an exam or a live class. */
const busyScreen = () => /\/(exam\/[^/]+\/take|live\/)/.test(location.pathname);

const plugin = async () => (await import("@capgo/capacitor-updater")).CapacitorUpdater as any;

export async function otaReady() {
  if (!native()) return;
  try { await (await plugin()).notifyAppReady(); } catch { /* not available */ }
}

/** Looks for a newer build and downloads it. Returns a short status for the "Check for updates" button. */
export async function otaCheck(force = false): Promise<"none" | "ready" | "latest" | "busy" | "error" | "web"> {
  if (!native()) return "web";
  if (checking) return "busy";
  if (!force && Date.now() - last < 20 * 60_000) return "none";
  checking = true; last = Date.now();
  try {
    const r = await CapacitorHttp.get({ url: `${BASE}ota-latest.json?t=${Date.now()}`, responseType: "text" } as any);
    const l = typeof r.data === "string" ? JSON.parse(r.data) : r.data;
    if (!l || !Number(l.build) || typeof l.url !== "string" || !l.url.startsWith(BASE)) return "error";
    if (Number(l.build) <= BUILD) return "latest";
    const info = await CapApp.getInfo();
    if (Number(l.minNative || 0) > (parseInt(info.build) || 0)) return "latest"; // needs a newer APK, not an over-the-air update
    const u = await plugin(), ver = `1.0.${l.build}`;
    const have = ((await u.list())?.bundles || []).find((b: any) => b.version === ver && b.status !== "error");
    const b = have || (await u.download({ url: l.url, version: ver }));
    await u.next({ id: b.id });
    staged = { id: b.id };
    return "ready";
  } catch { return "error"; } finally { checking = false; }
}

export function initOta() {
  if (!native()) return;
  setTimeout(() => { otaCheck().catch(() => {}); }, 8000);
  CapApp.addListener("appStateChange", async (s) => {
    if (s.isActive) { otaCheck().catch(() => {}); return; }
    if (staged && !busyScreen()) { try { await (await plugin()).set(staged); } catch { /* the next normal start will use it */ } }
  });
}
