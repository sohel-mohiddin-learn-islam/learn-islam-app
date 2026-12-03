/** Islamic inheritance (faraid) for the most common families. Exact fractions, no rounding until the end. */
export type Heirs = { husband: number; wives: number; sons: number; daughters: number; father: number; mother: number; brothers: number; sisters: number };
export type Share = { key: keyof Heirs; label: string; count: number; num: number; den: number; note: string };
export type Result = { shares: Share[]; notes: string[]; blocked: string[] };

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
type F = [number, number];
const norm = (f: F): F => { const g = gcd(Math.abs(f[0]), f[1]) || 1; return [f[0] / g, f[1] / g]; };
const add = (a: F, b: F): F => norm([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]);
const sub = (a: F, b: F): F => norm([a[0] * b[1] - b[0] * a[1], a[1] * b[1]]);
const mul = (a: F, b: F): F => norm([a[0] * b[0], a[1] * b[1]]);
const div = (a: F, b: F): F => norm([a[0] * b[1], a[1] * b[0]]);
const gt = (a: F, b: F) => a[0] * b[1] > b[0] * a[1];
const ZERO: F = [0, 1], ONE: F = [1, 1];

export function computeFaraid(h: Heirs): Result {
  const notes: string[] = [], blocked: string[] = [];
  const kids = h.sons + h.daughters, hasSon = h.sons > 0, sibs = h.brothers + h.sisters;
  const spouse = h.husband > 0 || h.wives > 0;
  const fixed: { key: keyof Heirs; f: F; note: string }[] = [];
  const set = (key: keyof Heirs, f: F, note: string) => fixed.push({ key, f, note });

  if (h.husband) set("husband", kids ? [1, 4] : [1, 2], kids ? "¼ because there are children" : "½ because there are no children");
  if (h.wives) set("wives", kids ? [1, 8] : [1, 4], (kids ? "⅛" : "¼") + " shared equally between the wives");

  // mother
  if (h.mother) {
    if (kids || sibs >= 2) set("mother", [1, 6], kids ? "⅙ because there are children" : "⅙ because there are two or more siblings");
    else if (h.father && spouse) set("mother", [-1, 3], "⅓ of what is left after the spouse (the rule of the two Umar cases)");
    else set("mother", [1, 3], "⅓ because there are no children or siblings");
  }
  // father
  if (h.father) {
    if (hasSon) set("father", [1, 6], "⅙ because there is a son");
    else if (h.daughters) set("father", [1, 6], "⅙ and also takes the remainder as a residuary heir");
  }
  // daughters
  if (h.daughters && !hasSon) set("daughters", h.daughters === 1 ? [1, 2] : [2, 3], h.daughters === 1 ? "½ (one daughter)" : "⅔ shared equally (two or more daughters)");
  // siblings
  if (sibs) {
    if (hasSon || h.father) { if (h.brothers) blocked.push("Brothers are blocked by a son or the father"); if (h.sisters) blocked.push("Sisters are blocked by a son or the father"); }
    else if (h.daughters && !h.brothers) { /* sisters become residuary with daughters */ }
    else if (!kids && !h.brothers) set("sisters", h.sisters === 1 ? [1, 2] : [2, 3], h.sisters === 1 ? "½ (one sister)" : "⅔ shared equally (two or more sisters)");
  }
  const sisBlocked = hasSon || !!h.father;

  // first pass: sum of fixed shares (the Umar-case mother share is a fraction of the remainder)
  let total = ZERO;
  for (const x of fixed) if (x.f[0] > 0) total = add(total, x.f);
  const umar = fixed.find((x) => x.f[0] < 0);
  if (umar) { const rest = sub(ONE, total); umar.f = mul(rest, [1, 3]); total = add(total, umar.f); }

  // residuary heirs
  type Res = { key: keyof Heirs; w: number };
  const res: Res[] = [];
  if (hasSon) { res.push({ key: "sons", w: 2 * h.sons }); if (h.daughters) res.push({ key: "daughters", w: h.daughters }); }
  else if (h.father) res.push({ key: "father", w: 1 });
  else if (!sisBlocked && h.brothers) { res.push({ key: "brothers", w: 2 * h.brothers }); if (h.sisters) res.push({ key: "sisters", w: h.sisters }); }
  else if (!sisBlocked && h.sisters && h.daughters) res.push({ key: "sisters", w: 1 });

  let remainder = sub(ONE, total);
  const out = new Map<keyof Heirs, F>(); const note = new Map<keyof Heirs, string>();
  for (const x of fixed) { out.set(x.key, x.f); note.set(x.key, x.note); }

  if (gt(total, ONE)) {
    // awl: the fixed shares add up to more than one, so every share is reduced in proportion
    notes.push("The fixed shares add up to more than the whole estate, so each share is reduced in the same proportion (this is called awl).");
    for (const [k, v] of out) out.set(k, div(v, total));
    remainder = ZERO;
  } else if (remainder[0] > 0) {
    if (res.length) {
      const sumW = res.reduce((a, r) => a + r.w, 0);
      for (const r of res) { const part = mul(remainder, [r.w, sumW]); out.set(r.key, add(out.get(r.key) || ZERO, part)); note.set(r.key, (note.get(r.key) ? note.get(r.key) + " + " : "") + "the remainder as a residuary heir"); }
      remainder = ZERO;
    } else {
      // radd: nobody takes the remainder, so it goes back to the blood relatives with fixed shares (never the spouse)
      const back = [...out.entries()].filter(([k]) => k !== "husband" && k !== "wives");
      if (back.length) {
        const sumBack = back.reduce((a, [, v]) => add(a, v), ZERO);
        const spouseShare = ["husband", "wives"].reduce((a, k) => add(a, out.get(k as keyof Heirs) || ZERO), ZERO);
        const pool = sub(ONE, spouseShare);
        for (const [k, v] of back) { out.set(k, mul(div(v, sumBack), pool)); note.set(k, (note.get(k) || "") + " (increased because nothing else was left to distribute: radd)"); }
        notes.push("Some of the estate was left over and nobody takes it as a residuary heir, so it goes back to the blood relatives in proportion to their shares (radd). The husband or wife does not receive it.");
      } else notes.push("Nobody is entitled to the rest in this simple calculator. It would go to more distant relatives or the state, so please ask a scholar.");
    }
  }
  const label: Record<keyof Heirs, string> = { husband: "Husband", wives: "Wife / wives", sons: "Son(s)", daughters: "Daughter(s)", father: "Father", mother: "Mother", brothers: "Full brother(s)", sisters: "Full sister(s)" };
  const shares: Share[] = [];
  for (const [k, v] of out) if (v[0] > 0) shares.push({ key: k, label: label[k], count: h[k], num: v[0], den: v[1], note: note.get(k) || "" });
  const order: (keyof Heirs)[] = ["husband", "wives", "sons", "daughters", "father", "mother", "brothers", "sisters"];
  shares.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  return { shares, notes, blocked };
}

/** Estate left to share: after funeral costs and debts, and a will for non-heirs of at most one third. */
export const netEstate = (estate: number, funeral: number, debts: number, will: number) => { const afterDebts = Math.max(0, estate - funeral - debts); const w = Math.min(Math.max(0, will), afterDebts / 3); return { afterDebts, will: w, net: afterDebts - w }; };
