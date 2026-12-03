import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

export type CardInput = { arabic?: string; text: string; source: string; theme?: number };
export const THEMES: { name: string; from: string; to: string; ink: string; accent: string }[] = [
  { name: "Emerald", from: "#0f5a47", to: "#06140f", ink: "#ffffff", accent: "#fde68a" },
  { name: "Night", from: "#1e2a5a", to: "#080c1f", ink: "#f1f5f9", accent: "#a5b4fc" },
  { name: "Sand", from: "#f6ecd2", to: "#e2cf9d", ink: "#3b2f12", accent: "#8a6d1d" },
  { name: "Rose", from: "#7a1f3d", to: "#2b0a17", ink: "#fff1f5", accent: "#fda4af" },
];

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean); const lines: string[] = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}

/** Draws a 1080x1350 picture of a verse or hadith, ready to post. */
export async function renderCard(c: CardInput): Promise<Blob> {
  const W = 1080, H = 1350, th = THEMES[(c.theme ?? 0) % THEMES.length];
  try { await Promise.all([document.fonts.load("56px Amiri"), document.fonts.load("40px Poppins")]); } catch { /* fonts optional */ }
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const ctx = cv.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, th.from); g.addColorStop(1, th.to); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = th.accent + "55"; ctx.lineWidth = 3; ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.textAlign = "center"; ctx.fillStyle = th.accent; ctx.font = "64px Amiri, serif"; ctx.fillText("﷽", W / 2, 150);
  // measure everything first so the block is centred
  const blocks: { lines: string[]; font: string; lh: number; color: string; rtl?: boolean }[] = [];
  const fit = (txt: string, sizes: number[], family: string, max: number, rtl: boolean) => { for (const sz of sizes) { ctx.font = `${sz}px ${family}`; (ctx as any).direction = rtl ? "rtl" : "ltr"; const l = wrap(ctx, txt, max); if (l.length * sz * 1.5 <= (c.arabic ? 380 : 700) || sz === sizes[sizes.length - 1]) return { lines: l, sz }; } return { lines: [txt], sz: 30 }; };
  if (c.arabic) { const a = fit(c.arabic, [60, 52, 46, 40, 34], "Amiri, serif", 880, true); blocks.push({ lines: a.lines, font: `${a.sz}px Amiri, serif`, lh: a.sz * 1.75, color: th.ink, rtl: true }); }
  const t = fit(c.text, c.arabic ? [38, 34, 30, 27, 24] : [50, 44, 40, 36, 32, 28], "Poppins, sans-serif", 880, false); blocks.push({ lines: t.lines, font: `${t.sz}px Poppins, sans-serif`, lh: t.sz * 1.5, color: c.arabic ? th.ink + "dd" : th.ink });
  const total = blocks.reduce((a, b) => a + b.lines.length * b.lh, 0) + (blocks.length > 1 ? 50 : 0);
  let y = Math.max(250, (H - total) / 2 + 20);
  blocks.forEach((b, i) => { ctx.font = b.font; ctx.fillStyle = b.color; (ctx as any).direction = b.rtl ? "rtl" : "ltr"; ctx.textAlign = "center"; for (const l of b.lines) { y += b.lh; ctx.fillText(l, W / 2, y); } if (i === 0 && blocks.length > 1) y += 50; });
  (ctx as any).direction = "ltr"; ctx.fillStyle = th.accent; ctx.font = "600 34px Poppins, sans-serif"; ctx.fillText("— " + c.source, W / 2, H - 190);
  ctx.fillStyle = th.ink + "aa"; ctx.font = "30px Poppins, sans-serif"; ctx.fillText("Learn Islam app", W / 2, H - 120);
  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), "image/png"));
}

const toBase64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onloadend = () => res(String(r.result).split(",")[1] || ""); r.onerror = rej; r.readAsDataURL(b); });

/** Opens the phone's share sheet with the picture. Falls back to saving the picture when sharing files is not possible. */
export async function shareImage(blob: Blob, text: string): Promise<"shared" | "saved" | "failed"> {
  try {
    if (Capacitor.isNativePlatform()) {
      const name = `learn-islam-${Date.now()}.png`;
      const f = await Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: Directory.Cache });
      await Share.share({ title: "Learn Islam", text, files: [f.uri], dialogTitle: "Share" });
      return "shared";
    }
    const file = new File([blob], "learn-islam.png", { type: "image/png" });
    if ((navigator as any).canShare?.({ files: [file] })) { await (navigator as any).share({ files: [file], text }); return "shared"; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "learn-islam.png"; a.click(); return "saved";
  } catch (e: any) { return e?.name === "AbortError" ? "shared" : "failed"; }
}
