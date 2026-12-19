import { certUrl, type Cert } from "./certs";

const W = 2000, H = 1414; // A4 landscape
const GOLD = "#b8892b", GREEN = "#0b5d46", INK = "#1d2a25", CREAM = "#fffdf5";

const wrap = (ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) => {
  const words = text.split(/\s+/).filter(Boolean), lines: string[] = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { const keep = lines.slice(0, maxLines); keep[maxLines - 1] = keep[maxLines - 1].replace(/\s*\S*$/, "") + "…"; return keep; }
  return lines;
};
/** Largest font size (from `sizes`) at which the text fits on one line of width maxW. */
const fit = (ctx: CanvasRenderingContext2D, text: string, font: (n: number) => string, sizes: number[], maxW: number) => {
  for (const n of sizes) { ctx.font = font(n); if (ctx.measureText(text).width <= maxW) return n; }
  return sizes[sizes.length - 1];
};
const spaced = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number) => {
  const w = Array.from(text).reduce((a, ch) => a + ctx.measureText(ch).width + gap, -gap); let cx = x - w / 2; ctx.textAlign = "left";
  for (const ch of text) { ctx.fillText(ch, cx, y); cx += ctx.measureText(ch).width + gap; }
  ctx.textAlign = "center";
};
const fmtDate = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

async function qrImage(text: string): Promise<HTMLImageElement | null> {
  try {
    const m: any = await import("qrcode");
    const url: string = await (m.default || m).toDataURL(text, { margin: 1, width: 360, errorCorrectionLevel: "M", color: { dark: "#0b3d2e", light: "#ffffff" } });
    return await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = url; });
  } catch { return null; }
}

/** Draws the certificate. The QR code and the code number let anyone check it online. */
export async function drawCert(c: Cert): Promise<HTMLCanvasElement> {
  try { await Promise.all([document.fonts.load("700 40px Amiri"), document.fonts.load("italic 400 40px Amiri"), document.fonts.load("600 30px Poppins"), document.fonts.load("400 30px Poppins")]); } catch { /* fonts are optional */ }
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d")!; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  // paper
  ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1200); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(184,137,43,0.10)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // double border with corners
  ctx.strokeStyle = GREEN; ctx.lineWidth = 14; ctx.strokeRect(46, 46, W - 92, H - 92);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.strokeRect(76, 76, W - 152, H - 152);
  ctx.fillStyle = GOLD; for (const [x, y] of [[76, 76], [W - 76, 76], [76, H - 76], [W - 76, H - 76]]) { ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill(); }
  // header
  ctx.fillStyle = GREEN; ctx.font = "700 62px Amiri, serif"; (ctx as any).direction = "rtl"; ctx.fillText("بسم الله الرحمن الرحيم", W / 2, 210); (ctx as any).direction = "ltr";
  ctx.fillStyle = INK; const sn = c.schoolName.toUpperCase(); ctx.font = `600 ${fit(ctx, sn, (n) => `600 ${n}px Poppins, sans-serif`, [44, 38, 32, 27, 23], 1500)}px Poppins, sans-serif`; spaced(ctx, sn, W / 2, 300, 6);
  ctx.fillStyle = GREEN; ctx.font = "700 150px Amiri, Georgia, serif"; spaced(ctx, "CERTIFICATE", W / 2, 470, 10);
  ctx.fillStyle = GOLD; ctx.font = "600 38px Poppins, sans-serif"; spaced(ctx, "OF COMPLETION", W / 2, 540, 14);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W / 2 - 220, 585); ctx.lineTo(W / 2 + 220, 585); ctx.stroke();
  // body
  ctx.fillStyle = "#4b5a54"; ctx.font = "400 34px Poppins, sans-serif"; ctx.fillText("This is to certify that", W / 2, 665);
  ctx.fillStyle = INK; const ns = fit(ctx, c.studentName, (n) => `italic 700 ${n}px Amiri, Georgia, serif`, [130, 112, 96, 82, 70, 58], 1500); ctx.font = `italic 700 ${ns}px Amiri, Georgia, serif`; ctx.fillText(c.studentName, W / 2, 800);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 650, 835); ctx.lineTo(W / 2 + 650, 835); ctx.stroke();
  ctx.fillStyle = "#4b5a54"; ctx.font = "400 34px Poppins, sans-serif"; ctx.fillText("has successfully completed the course", W / 2, 905);
  ctx.fillStyle = GREEN; ctx.font = "700 62px Poppins, sans-serif"; let cl = wrap(ctx, c.courseName, 1500, 1);
  let cs = 62; if (wrap(ctx, c.courseName, 1500, 3).length > 1) { cs = 52; ctx.font = "700 52px Poppins, sans-serif"; cl = wrap(ctx, c.courseName, 1500, 2); }
  cl.forEach((l, i) => ctx.fillText(l, W / 2, 990 + i * 64));
  const y = 990 + (cl.length - 1) * 64 + (cs > 52 ? 70 : 62);
  ctx.fillStyle = "#4b5a54"; ctx.font = "400 32px Poppins, sans-serif"; ctx.fillText(`Completed on ${fmtDate(c.completedAt)}${c.grade ? `  ·  Result: ${c.grade}` : ""}`, W / 2, y);
  // signature (left)
  const sy = 1215; ctx.fillStyle = INK; ctx.font = "italic 700 52px Amiri, Georgia, serif"; ctx.fillText(c.scholarName, 420, sy - 18);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(220, sy); ctx.lineTo(620, sy); ctx.stroke();
  ctx.fillStyle = "#4b5a54"; ctx.font = "500 26px Poppins, sans-serif"; ctx.fillText("Scholar / Instructor", 420, sy + 36); ctx.font = "400 22px Poppins, sans-serif"; ctx.fillText(c.schoolName, 420, sy + 66);
  // seal (centre)
  const sx = W / 2, sc = 1216; ctx.fillStyle = GOLD; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 76 : 86; ctx.lineTo(sx + Math.cos(a) * r, sc + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
  ctx.fillStyle = CREAM; ctx.beginPath(); ctx.arc(sx, sc, 62, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = GREEN; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, sc, 55, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = GREEN; ctx.font = "700 30px Amiri, serif"; ctx.fillText("Learn", sx, sc - 2); ctx.fillText("Islam", sx, sc + 30);
  // QR (right)
  const q = await qrImage(certUrl(c.id)), qx = 1530, qy = 1068, qs = 200;
  ctx.fillStyle = "#fff"; ctx.fillRect(qx, qy, qs, qs); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(qx, qy, qs, qs); if (q) ctx.drawImage(q, qx + 7, qy + 7, qs - 14, qs - 14);
  ctx.fillStyle = "#4b5a54"; ctx.font = "500 22px Poppins, sans-serif"; ctx.fillText("Scan to verify", qx + qs / 2, qy + qs + 30);
  // footer
  ctx.fillStyle = "#55645e"; ctx.font = "400 19px Poppins, sans-serif"; ctx.fillText(`No. ${c.id}  ·  Student ID ${c.studentId}  ·  Issued ${fmtDate(c.issuedAt)}  ·  Verify: ${certUrl(c.id)}`, W / 2, 1322);
  return cv;
}

const blobOf = (cv: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("no image"))), type, q));
export async function certPng(c: Cert): Promise<Blob> { return blobOf(await drawCert(c), "image/png"); }

/** A one-page A4 landscape PDF that holds the certificate picture. */
export async function certPdf(c: Cert): Promise<Blob> {
  const cv = await drawCert(c), jpg = new Uint8Array(await (await blobOf(cv, "image/jpeg", 0.93)).arrayBuffer());
  const enc = new TextEncoder(), parts: Uint8Array[] = [], offs: number[] = []; let len = 0;
  const put = (x: string | Uint8Array) => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  put("%PDF-1.4\n");
  const obj = (n: number, body: string | Uint8Array[]) => { offs[n] = len; put(`${n} 0 obj\n`); if (typeof body === "string") put(body); else body.forEach(put); put("\nendobj\n"); };
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");
  obj(4, [enc.encode(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`), jpg, enc.encode("\nendstream")]);
  const content = "q 842 0 0 595 0 0 cm /Im0 Do Q";
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len; put("xref\n0 6\n0000000000 65535 f \n"); for (let n = 1; n <= 5; n++) put(String(offs[n]).padStart(10, "0") + " 00000 n \n");
  put(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}
