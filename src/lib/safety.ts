/* Client-side safety: abusive-word filter and send throttling. This is a first line of defence only;
   the admin report flow is the real check. */
const BAD = ["fuck", "shit", "bitch", "bastard", "asshole", "dick", "pussy", "slut", "whore", "cunt", "motherfucker", "madarchod", "behenchod", "bhenchod", "chutiya", "randi", "harami", "gandu", "lund", "bhosdi", "kutta", "kamina"];
const norm = (s: string) => s.toLowerCase().replace(/[@4]/g, "a").replace(/[1!|]/g, "i").replace(/0/g, "o").replace(/\$/g, "s").replace(/3/g, "e").replace(/[^a-z\s]/g, "").replace(/(.)\1{2,}/g, "$1$1");
export function hasAbuse(text: string): boolean {
  const n = norm(text), words = n.split(/\s+/), squashed = n.replace(/\s+/g, "");
  return BAD.some((b) => words.includes(b) || (b.length >= 6 && squashed.includes(b)));
}
const last: Record<string, number[]> = {};
/** Throws if the text is abusive or the person is sending too fast (max `n` per `ms`). */
export function guardSend(key: string, text: string, n = 8, ms = 20000) {
  if (hasAbuse(text)) throw new Error("Please keep it respectful. This message has words that are not allowed. See the Community Guidelines.");
  const now = Date.now(), a = (last[key] = (last[key] || []).filter((t) => now - t < ms));
  if (a.length >= n) throw new Error("You are sending too fast. Please wait a few seconds.");
  a.push(now);
}

/** Links, phone numbers, emails and chat-app names. Students may not post them in live rooms (scam and spam protection). */
export function hasContactInfo(text: string): boolean {
  const t = text.toLowerCase();
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|in|net|org|me|io|co|app|link|xyz|ly|pk)\b)/.test(t)) return true;
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/.test(t)) return true;
  if (/(whats\s*app|telegram|t\.me|wa\.me|signal|insta(gram)?\s*id|gpay|phonepe|paytm|upi)/.test(t)) return true;
  return (t.replace(/[\s.\-()+]/g, "").match(/\d{7,}/) || []).length > 0;
}
