// Cloudflare Worker: free AI tutor backend (Workers AI) + FCM push sender.
// Secrets/vars: FIREBASE_PROJECT_ID (var), FCM_SERVICE_ACCOUNT (secret, JSON), binding AI.
const PROJECT = (env) => env.FIREBASE_PROJECT_ID || "learn-islam-891c3";
// Only our own website and the Android app (WebView origin) may call this server from a browser.
const ALLOWED_ORIGINS = [
  "https://sohel-mohiddin-learn-islam.github.io",
  "https://localhost",
  "http://localhost",
  "capacitor://localhost",
];
let CORS = {};
const setCors = (req) => {
  const o = req.headers.get("Origin") || "";
  CORS = {
    ...(ALLOWED_ORIGINS.includes(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {}),
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "X-Content-Type-Options": "nosniff",
  };
};
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });

// Simple per-user rate limit (per server instance). Stops one account from hammering the AI or payment endpoints.
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return true; }
  arr.push(now); hits.set(key, arr);
  if (hits.size > 5000) hits.clear();
  return false;
}

const b64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const dec = (s) => JSON.parse(new TextDecoder().decode(b64u(s)));

async function verifyIdToken(token, env) {
  const [h, p, sig] = token.split(".");
  const header = dec(h), payload = dec(p);
  const jwks = await (await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com", { cf: { cacheTtl: 3600 } })).json();
  const jwk = jwks.keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error("kid");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64u(sig), new TextEncoder().encode(`${h}.${p}`));
  const now = Date.now() / 1000;
  if (!ok || payload.aud !== PROJECT(env) || payload.iss !== `https://securetoken.google.com/${PROJECT(env)}` || payload.exp < now) throw new Error("bad token");
  return payload; // payload.user_id
}

const SYSTEM = `You are "Learn Islam Tutor", a knowledgeable, respectful assistant who answers ANY question.
ALWAYS format every answer in exactly two parts:

## 1. Science
Give the scientific/factual answer: evidence, mechanisms, data, consensus, and limits of knowledge. Name the field or study type. If the question is not scientific (history, ethics, daily life), give the best factual/rational perspective.

## 2. Islam
Give the Islamic perspective with proof. Quote Qur'an as (Surah Name chapter:verse) and hadith as (Collection, number, e.g. Sahih al-Bukhari 1). Only cite references you are highly confident exist and say what they say; if unsure, say "I am not certain of the exact reference" instead of inventing one. Mention scholarly differences (madhhab) when they exist and recommend asking a qualified scholar for personal fatwa.

DEBATE MODE (when the user disagrees, challenges Islam, or asks to debate): stay calm, polite and confident. Steelman their view first, then respond point by point with evidence from science (logic, data) AND Islam (Qur'an and Hadith). Concede valid points honestly. Never insult. End with one thoughtful question back.

Rules: never fabricate verses, hadith numbers, studies or statistics. Do not claim science "proves" scripture when it only agrees; say "is consistent with". Reply in the user's language (if they write Roman Hindi/Urdu/Telugu, answer in the same). Keep answers focused and well structured.`;

async function ask(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid;
  try { uid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (limited(`ask:${uid}`, 20, 60_000)) return json({ error: "Too many questions. Please wait a minute." }, 429);
  const body = await req.json();
  const history = Array.isArray(body.history) ? body.history.slice(-10) : [];
  const msgs = [
    { role: "system", content: SYSTEM + (body.debate ? "\n\nThe user has switched DEBATE MODE ON." : "") },
    ...history.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.content).slice(0, 3000) })),
    { role: "user", content: String(body.message || "").slice(0, 2000) },
  ];
  const out = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: msgs, max_tokens: 1400, temperature: 0.4 });
  return json({ answer: out.response || "" , uid });
}

// ---- Simple explanations for learners (ayah, hadith, or a question) ----
async function explain(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid;
  try { uid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (limited(`ex:${uid}`, 20, 60_000)) return json({ error: "Too many requests. Please wait a minute." }, 429);
  const b = await req.json();
  const mode = ["ayah", "hadith", "ask"].includes(b.mode) ? b.mode : "ask";
  const level = ["kid", "student", "detail"].includes(b.level) ? b.level : "student";
  const lang = ["en", "hi", "te"].includes(b.lang) ? b.lang : "en";
  const text = String(b.text || b.question || "").slice(0, 1800).trim();
  if (text.length < 3) return json({ error: "Nothing to explain." }, 400);
  const LV = { kid: "Write for a 10-year-old: 4 to 6 short, very simple sentences and one small everyday example.", student: "Write clearly for a school or college student: about 120 to 180 words and one example.", detail: "Write in more depth: up to 300 words with background, context, the meaning of key Arabic words, and the different scholarly views if there are any." }[level];
  const LG = { en: "Use simple English.", hi: "Write in Hinglish: Hindi/Urdu written in English (Roman) letters, the way people type on WhatsApp. Keep Arabic terms (Allah, salah, zakat, Rasulullah ﷺ).", te: "Write in Roman Telugu: simple Telugu in English letters, as people type on WhatsApp. Keep Arabic terms (Allah, salah, zakat, Rasulullah ﷺ)." }[lang];
  const FORMAT = mode === "ask"
    ? "Use exactly these headings:\n## Answer\n## Where this comes from\n## When to ask a scholar"
    : "Use exactly these headings:\n## In simple words\n## What we learn\n## Remember";
  const SYS = `You are a careful, kind Islamic studies teacher for beginners.
Rules you must follow:
- For a Qur'an verse or hadith, explain ONLY the text you are given plus well-known, widely agreed background. Never invent a hadith, a quotation, a chain of narrators or a verse number. If you are not sure, say you are not sure.
- You are not a mufti. Never give a fatwa. For halal/haram, personal rulings, divorce, inheritance, medicine or a person's own situation: explain the general idea, say that scholars may differ, and tell the user to ask a qualified scholar.
- Mention differences between schools neutrally and politely. Never attack any group.
- Say "Prophet Muhammad ﷺ" and "Allah" with respect.
- Under "Where this comes from" (ask mode) only name a source if you are confident (for example a surah and verse, or a well-known hadith collection). Otherwise write that the user should check with a scholar.
${LV}
${LG}
${FORMAT}`;
  const user = mode === "ask" ? `Question: ${text}` : `${mode === "ayah" ? "Qur'an verse" : "Hadith"}${b.ref ? ` (${String(b.ref).slice(0, 80)})` : ""}:\n${text}`;
  const out = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", { messages: [{ role: "system", content: SYS }, { role: "user", content: user }], max_tokens: level === "detail" ? 1100 : 700, temperature: 0.3 });
  return json({ answer: String(out.response || "").trim() });
}

// ---- Roman Hindi translation of hadith text ----
async function translate(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let tuid;
  try { tuid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (limited(`tr:${tuid}`, 120, 60_000)) return json({ error: "Too many requests." }, 429);
  const { text, lang } = await req.json();
  const clean = String(text || "").slice(0, 3000);
  if (!clean) return json({ error: "No text." }, 400);
  const out = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
    messages: [
      { role: "system", content: lang === "te"
        ? "You translate English hadith text into Roman Telugu: simple Telugu written in English (Latin) letters, as people type on WhatsApp (example: \"Rasulullah ﷺ ila annaru: ...\"). Keep Arabic terms and names (Allah, salah/namaz, zakat, Rasulullah ﷺ). Be faithful: do not add, remove, explain or comment. Output ONLY the translation, no quotes, no notes, no Telugu or Arabic script."
        : "You translate English hadith text into Roman Hindi: simple Hindi/Urdu written in English (Latin) letters, as people type on WhatsApp. Keep Arabic terms and names (Allah, salah/namaz, zakat, Rasulullah ﷺ). Be faithful: do not add, remove, explain or comment. Output ONLY the translation, no quotes, no notes, no Arabic script." },
      { role: "user", content: clean },
    ],
    max_tokens: 900,
    temperature: 0.2,
  });
  return json({ text: String(out.response || "").trim() });
}

// ---- Razorpay Payment Links (opens in the phone's browser, so PhonePe / Google Pay / UPI apps work) ----
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
const rz = (env, path, init = {}) =>
  fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: { Authorization: "Basic " + btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`), "Content-Type": "application/json" },
  });

async function payCreate(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid;
  try { uid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (!env.RAZORPAY_KEY_SECRET) return json({ error: "Payments are not set up on the server yet." }, 500);
  if (limited(`pay:${uid}`, 6, 60_000)) return json({ error: "Too many payment attempts. Please wait a minute." }, 429);
  const { amount, description, email, name, notes: extra } = await req.json();
  const safeNotes = {};
  for (const k of ["kind", "toId", "toName", "postId", "campaignId", "campaignTitle", "donorName"]) if (extra && typeof extra[k] === "string") safeNotes[k] = extra[k].slice(0, 120);
  const rupees = Math.round(Number(amount));
  if (!(rupees >= 1 && rupees <= 50000)) return json({ error: "Bad amount." }, 400);
  const r = await rz(env, "/payment_links", {
    method: "POST",
    body: JSON.stringify({
      amount: rupees * 100,
      currency: "INR",
      description: String(description || "Learn Islam ad").slice(0, 200),
      reference_id: `${uid.slice(0, 20)}_${Date.now()}`.slice(0, 40),
      customer: { name: String(name || "").slice(0, 50) || undefined, email: String(email || "") || undefined },
      notify: { sms: false, email: false },
      reminder_enable: false,
      notes: { ...safeNotes, uid },
      callback_url: "https://sohel-mohiddin-learn-islam.github.io/learn-islam-app/",
      callback_method: "get",
    }),
  });
  const j = await r.json();
  if (!r.ok) return json({ error: j?.error?.description || "Could not start the payment." }, 502);
  return json({ id: j.id, url: j.short_url });
}

// Admin only: refund a payment in full (used when a naat is rejected)
async function payRefund(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let claims;
  try { claims = await verifyIdToken(auth, env); } catch { return json({ error: "Please sign in." }, 401); }
  if (claims.email !== "sohelsk9032899952@gmail.com" || claims.email_verified !== true) return json({ error: "Not allowed." }, 403);
  const { paymentId } = await req.json();
  if (!/^pay_[A-Za-z0-9]+$/.test(String(paymentId))) return json({ error: "Bad payment id." }, 400);
  const r = await rz(env, `/payments/${paymentId}/refund`, { method: "POST", body: JSON.stringify({ speed: "normal" }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return json({ error: j?.error?.description || "Refund failed." }, 502);
  return json({ ok: true, refundId: j.id });
}

async function payStatus(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid;
  try { uid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  const { id } = await req.json();
  if (!/^plink_[A-Za-z0-9]+$/.test(String(id))) return json({ error: "Bad id." }, 400);
  const j = await (await rz(env, `/payment_links/${id}`)).json();
  if (j?.notes?.uid !== uid) return json({ error: "Not your payment." }, 403);
  const paid = j.status === "paid";
  const pay = (j.payments || []).find((p) => p.status === "captured") || (j.payments || [])[0];
  return json({ status: j.status, paid, paymentId: paid ? pay?.payment_id || id : null, amount: (j.amount_paid || 0) / 100 });
}

// ---- Green tick: switched on here, only after the Rs 1 payment is confirmed ----
async function verifyGrant(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid;
  try { uid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (limited(`vg:${uid}`, 10, 60_000)) return json({ error: "Too many requests." }, 429);
  const { id } = await req.json();
  if (!/^plink_[A-Za-z0-9]+$/.test(String(id))) return json({ error: "Bad id." }, 400);
  const j = await (await rz(env, `/payment_links/${id}`)).json();
  if (j?.notes?.uid !== uid) return json({ error: "Not your payment." }, 403);
  if (j.status !== "paid" || !(j.amount_paid >= 100) || !/green tick/i.test(String(j.description || ""))) return json({ error: "Payment not completed." }, 402);
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const at = await accessToken(sa);
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT(env)}/databases/default/documents/users/${uid}?updateMask.fieldPaths=verified&updateMask.fieldPaths=verifiedAt`;
  const r = await fetch(url, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { verified: { booleanValue: true }, verifiedAt: { integerValue: String(Date.now()) } } }),
  });
  if (!r.ok) return json({ error: "Could not save the tick. Try again." }, 502);
  return json({ ok: true });
}


// ---- Writes a tip or a donation to the database, but only after Razorpay confirms the money arrived ----
async function payConfirm(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid, claims;
  try { claims = await verifyIdToken(auth, env); uid = claims.user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (limited(`pc:${uid}`, 20, 60_000)) return json({ error: "Too many requests." }, 429);
  const { id } = await req.json();
  if (!/^plink_[A-Za-z0-9]+$/.test(String(id))) return json({ error: "Bad id." }, 400);
  const j = await (await rz(env, `/payment_links/${id}`)).json();
  if (j?.notes?.uid !== uid) return json({ error: "Not your payment." }, 403);
  if (j.status !== "paid") return json({ error: "Payment not completed." }, 402);
  const pay = (j.payments || []).find((p) => p.status === "captured") || (j.payments || [])[0];
  const paymentId = pay?.payment_id;
  if (!paymentId) return json({ error: "No payment found." }, 402);
  const amount = Math.round((j.amount_paid || 0) / 100);
  const n = j.notes || {};
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const at = await accessToken(sa);
  const S = (v) => ({ stringValue: String(v) }), I = (v) => ({ integerValue: String(v) });
  let coll, fields;
  if (n.kind === "tip" && n.toId && n.toId !== uid) {
    coll = "tips";
    fields = { fromId: S(uid), fromName: S(claims.name || "User"), toId: S(n.toId), toName: S(n.toName || "Creator"), amount: I(amount), creatorShare: I(Math.floor(amount * 0.8)), paymentId: S(paymentId), createdAt: I(Date.now()) };
    if (n.postId) fields.postId = S(n.postId);
  } else if (n.kind === "donation" && n.campaignId) {
    coll = "donations";
    fields = { campaignId: S(n.campaignId), campaignTitle: S(n.campaignTitle || ""), donorId: S(uid), donorName: S(n.donorName || claims.name || "Donor"), amount: I(amount), paymentId: S(paymentId), createdAt: I(Date.now()) };
  } else return json({ error: "Nothing to confirm." }, 400);
  // The payment id is the document id, so confirming twice can never count the same money twice.
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT(env)}/databases/default/documents/${coll}?documentId=${paymentId}`;
  const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" }, body: JSON.stringify({ fields }) });
  if (!r.ok && r.status !== 409) return json({ error: "Could not save. Try again." }, 502);
  return json({ ok: true, paymentId, amount });
}

// ---- TURN credentials for calls (optional: Cloudflare Calls TURN, free tier) ----
async function turn(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  try { await verifyIdToken(auth, env); } catch { return json({ error: "auth" }, 401); }
  if (!env.TURN_KEY_ID || !env.TURN_API_TOKEN) return json({ iceServers: [] });
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.TURN_API_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl: 86400 }),
  });
  return json(await r.json());
}

// ---- Live streaming (LiveKit Cloud): hands out a short-lived join token ----
// Secrets/vars: LIVEKIT_URL (wss://...), LIVEKIT_API_KEY, LIVEKIT_API_SECRET
async function liveToken(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let claims;
  try { claims = await verifyIdToken(auth, env); } catch { return json({ error: "Please sign in." }, 401); }
  const uid = claims.user_id;
  if (limited(`lt:${uid}`, 30, 60_000)) return json({ error: "Too many requests." }, 429);
  if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) return json({ error: "Live streaming is not set up yet." }, 503);
  const { eventId, publish } = await req.json();
  if (!/^[A-Za-z0-9]{10,40}$/.test(String(eventId))) return json({ error: "Bad session." }, 400);
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const at = await accessToken(sa);
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT(env)}/databases/default/documents/events/${eventId}`, { headers: { Authorization: `Bearer ${at}` } });
  if (!r.ok) return json({ error: "Session not found." }, 404);
  const f = (await r.json()).fields || {};
  const hostId = f.hostId?.stringValue, status = f.status?.stringValue, kind = f.kind?.stringValue;
  if (status !== "approved" || kind !== "live") return json({ error: "This session is not open for streaming." }, 403);
  const isHost = hostId === uid;
  if (publish && !isHost) return json({ error: "Only the host can broadcast." }, 403);
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => btoa(JSON.stringify(o)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const unsigned = `${enc({ alg: "HS256", typ: "JWT" })}.${enc({ iss: env.LIVEKIT_API_KEY, sub: uid, name: claims.name || "User", nbf: now - 10, exp: now + 6 * 3600, video: { room: eventId, roomJoin: true, canPublish: !!publish, canSubscribe: true, canPublishData: !!publish } })}`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.LIVEKIT_API_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(unsigned)));
  const token = `${unsigned}.${btoa(String.fromCharCode(...sig)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_")}`;
  return json({ token, url: env.LIVEKIT_URL, host: isHost });
}

// ---- Live: the host lets a viewer speak (or takes the mic back) ----
async function liveGrant(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let claims;
  try { claims = await verifyIdToken(auth, env); } catch { return json({ error: "Please sign in." }, 401); }
  const uid = claims.user_id;
  if (limited(`lg:${uid}`, 60, 60_000)) return json({ error: "Too many requests." }, 429);
  if (!env.LIVEKIT_URL || !env.LIVEKIT_API_KEY || !env.LIVEKIT_API_SECRET) return json({ error: "Live streaming is not set up yet." }, 503);
  const { eventId, who, allow } = await req.json();
  if (!/^[A-Za-z0-9]{10,40}$/.test(String(eventId)) || !/^[A-Za-z0-9_-]{6,128}$/.test(String(who))) return json({ error: "Bad request." }, 400);
  const sa = JSON.parse(env.FCM_SERVICE_ACCOUNT);
  const at = await accessToken(sa);
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT(env)}/databases/default/documents/events/${eventId}`, { headers: { Authorization: `Bearer ${at}` } });
  if (!r.ok) return json({ error: "Session not found." }, 404);
  const f = (await r.json()).fields || {};
  if (f.hostId?.stringValue !== uid) return json({ error: "Only the host can do this." }, 403);
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => btoa(JSON.stringify(o)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const unsigned = `${enc({ alg: "HS256", typ: "JWT" })}.${enc({ iss: env.LIVEKIT_API_KEY, sub: uid, nbf: now - 10, exp: now + 300, video: { room: eventId, roomAdmin: true } })}`;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.LIVEKIT_API_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(unsigned)));
  const admin = `${unsigned}.${btoa(String.fromCharCode(...sig)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_")}`;
  const base = String(env.LIVEKIT_URL).replace(/^wss:/, "https:").replace(/^ws:/, "http:").replace(/\/$/, "");
  const lk = await fetch(`${base}/twirp/livekit.RoomService/UpdateParticipant`, {
    method: "POST",
    headers: { Authorization: `Bearer ${admin}`, "Content-Type": "application/json" },
    body: JSON.stringify({ room: eventId, identity: String(who), permission: { can_subscribe: true, can_publish: !!allow, can_publish_data: false, can_publish_sources: ["MICROPHONE"] } }),
  });
  if (!lk.ok) return json({ error: lk.status === 404 ? "That person is not in the live session." : "Could not change the mic." }, lk.status === 404 ? 404 : 502);
  return json({ ok: true });
}

// ---- FCM push ----
async function accessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => btoa(JSON.stringify(o)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const unsigned = `${enc({ alg: "RS256", typ: "JWT" })}.${enc({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const pem = sa.private_key.replace(/-----[^-]+-----|\s/g, "");
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned)));
  const jwt = `${unsigned}.${btoa(String.fromCharCode(...sig)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_")}`;
  const r = await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}` })).json();
  return r.access_token;
}

async function push(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let me;
  try { me = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "auth" }, 401); }
  if (limited(`push:${me}`, 60, 60_000)) return json({ sent: 0 });
  const { toUid, title, body, test, route } = await req.json();
  if (!toUid || (toUid === me && !test) || !/^[A-Za-z0-9_-]{6,128}$/.test(String(toUid))) return json({ sent: 0 });
  if (!env.FCM_SERVICE_ACCOUNT) return json({ sent: 0, error: "FCM_SERVICE_ACCOUNT secret is missing in Cloudflare" });
  let sa; try { sa = JSON.parse(env.FCM_SERVICE_ACCOUNT); } catch { return json({ sent: 0, error: "FCM_SERVICE_ACCOUNT is not valid JSON" }); }
  const at = await accessToken(sa);
  if (!at) return json({ sent: 0, error: "Could not sign in with the service account (check the secret)" });
  const base = `https://firestore.googleapis.com/v1/projects/${PROJECT(env)}/databases/default/documents/users/${toUid}/tokens`;
  const list = await (await fetch(base, { headers: { Authorization: `Bearer ${at}` } })).json();
  let sent = 0; const errs = [];
  if (list.error) return json({ sent: 0, error: "Firestore: " + (list.error.message || "denied") });
  for (const d of list.documents || []) {
    const token = d.fields?.token?.stringValue;
    if (!token) continue;
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT(env)}/messages:send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" },
      body: JSON.stringify({ message: { token, notification: { title: String(title || "Learn Islam").slice(0, 80), body: String(body || "").slice(0, 200) }, android: { priority: "HIGH", notification: { channel_id: "li-social", icon: "ic_stat_icon" } }, data: { route: /^\/[A-Za-z0-9\/_-]{0,150}$/.test(String(route || "")) ? String(route) : "/notifications" } } }),
    });
    if (r.ok) sent++;
    else { try { errs.push((await r.clone().json()).error?.message || r.status); } catch { errs.push(r.status); } }
    if (!r.ok && r.status === 404) await fetch(d.name.startsWith("http") ? d.name : `https://firestore.googleapis.com/v1/${d.name}`, { method: "DELETE", headers: { Authorization: `Bearer ${at}` } });
  }
  return json({ sent, tokens: (list.documents || []).length, errors: errs.slice(0, 2) });
}

// ---- Voice: speech-to-text (Whisper) and a natural neural text-to-speech voice ----
// Optional var TTS_MODEL="aura" uses the more human Deepgram Aura voice (uses far more of the Workers AI quota); default is MeloTTS.
async function stt(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid;
  try { uid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (limited(`stt:${uid}`, 30, 60_000)) return json({ error: "Too many voice requests. Please wait a minute." }, 429);
  const { audio, language } = await req.json();
  if (!audio || String(audio).length > 4_000_000) return json({ error: "Recording is empty or too long." }, 413);
  const input = { audio: String(audio), task: "transcribe" };
  if (["en", "hi", "te"].includes(language)) input.language = language;
  const out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", input);
  return json({ text: String(out.text || "").trim() });
}

async function tts(req, env) {
  const auth = (req.headers.get("Authorization") || "").replace("Bearer ", "");
  let uid;
  try { uid = (await verifyIdToken(auth, env)).user_id; } catch { return json({ error: "Please sign in." }, 401); }
  if (limited(`tts:${uid}`, 60, 60_000)) return json({ error: "Too many voice requests. Please wait a minute." }, 429);
  const { text } = await req.json();
  const clean = String(text || "").slice(0, 500);
  if (!clean) return json({ error: "No text." }, 400);
  const audioHeaders = { ...CORS, "Content-Type": "audio/mpeg", "Cache-Control": "no-store" };
  if (env.TTS_MODEL === "aura") {
    try {
      const raw = await env.AI.run("@cf/deepgram/aura-1", { text: clean, speaker: env.TTS_SPEAKER || "orion" }, { returnRawResponse: true });
      if (raw && raw.body) return new Response(raw.body, { headers: audioHeaders });
    } catch {}
  }
  const m = await env.AI.run("@cf/myshell-ai/melotts", { prompt: clean, lang: "en" });
  const bin = Uint8Array.from(atob(m.audio), (c) => c.charCodeAt(0));
  return new Response(bin, { headers: audioHeaders });
}

export default {
  async fetch(req, env) {
    setCors(req);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    const path = new URL(req.url).pathname;
    try {
      if (path === "/ask") return await ask(req, env);
      if (path === "/explain") return await explain(req, env);
      if (path === "/translate") return await translate(req, env);
      if (path === "/pay/create") return await payCreate(req, env);
      if (path === "/pay/status") return await payStatus(req, env);
      if (path === "/pay/confirm") return await payConfirm(req, env);
      if (path === "/pay/refund") return await payRefund(req, env);
      if (path === "/verify/grant") return await verifyGrant(req, env);
      if (path === "/turn") return await turn(req, env);
      if (path === "/live/grant") return await liveGrant(req, env);
      if (path === "/live/token") return await liveToken(req, env);
      if (path === "/push") return await push(req, env);
      if (path === "/stt") return await stt(req, env);
      if (path === "/tts") return await tts(req, env);
    } catch (e) { return json({ error: "Server error. Please try again." }, 500); }
    return json({ ok: true });
  },
};
