import { collection, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";

export type Place = { id: string; name: string; lat: number; lng: number; km: number; kind: "masjid" | "halal"; extra: string };
const km = (a: number, b: number, c: number, d: number) => { const R = 6371, r = Math.PI / 180, dl = (c - a) * r, dg = (d - b) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
async function overpass(body: string): Promise<any> {
  let last = "";
  for (let round = 0; round < 2; round++) {
    for (const url of MIRRORS) {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
      try {
        const r = await fetch(url + "?data=" + encodeURIComponent(body), { signal: ctl.signal });
        if (r.ok) { const txt = await r.text(); try { const j = JSON.parse(txt); clearTimeout(t); return j; } catch { last = "bad answer"; } } else last = "status " + r.status;
      } catch (e: any) { last = e?.name === "AbortError" ? "timeout" : "network"; }
      clearTimeout(t);
    }
    await new Promise((res) => setTimeout(res, 1500));
  }
  throw new Error("Could not reach the map service (" + last + "). Check your internet and tap Try again.");
}

/** Finds nearby masjids or halal food using OpenStreetMap data (no key needed). Results are remembered for a day. */
export async function findNearby(lat: number, lng: number, kind: "masjid" | "halal", radius = 4000): Promise<Place[]> {
  const ck = `li_near_${kind}_${lat.toFixed(2)}_${lng.toFixed(2)}`;
  try { const c = JSON.parse(localStorage.getItem(ck) || "null"); if (c && Date.now() - c.at < 86400000) return (c.list as Place[]).map((p) => ({ ...p, km: km(lat, lng, p.lat, p.lng) })).sort((a, b) => a.km - b.km); } catch { /* ignore */ }
  const f = kind === "masjid"
    ? `nwr(around:${radius},${lat},${lng})["amenity"="place_of_worship"]["religion"="muslim"];`
    : `nwr(around:${radius},${lat},${lng})["amenity"="restaurant"]["diet:halal"="yes"];nwr(around:${radius},${lat},${lng})["amenity"="fast_food"]["diet:halal"="yes"];nwr(around:${radius},${lat},${lng})["amenity"="restaurant"]["diet:halal"="only"];nwr(around:${radius},${lat},${lng})["amenity"="cafe"]["diet:halal"="yes"];`;
  const j = await overpass(`[out:json][timeout:25];(${f});out center 60;`);
  const list: Place[] = (j.elements || []).map((e: any) => {
    const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon, t = e.tags || {};
    return { id: `${e.type}${e.id}`, name: t.name || t["name:en"] || (kind === "masjid" ? "Masjid" : "Halal restaurant"), lat: la, lng: lo, km: km(lat, lng, la, lo), kind, extra: [t.cuisine, t["addr:street"], t.opening_hours].filter(Boolean).join(" · ") };
  }).filter((p: Place) => p.lat && p.lng).sort((a: Place, b: Place) => a.km - b.km).slice(0, 40);
  if (list.length) { try { localStorage.setItem(ck, JSON.stringify({ at: Date.now(), list })); } catch { /* ignore */ } }
  return list;
}
export type Rating = { placeId: string; uid: string; stars: number; text: string; name: string };
export async function getRatings(placeId: string): Promise<Rating[]> { return (await getDocs(query(collection(db, "placeRatings"), where("placeId", "==", placeId)))).docs.map((d) => d.data() as Rating); }
export const saveRating = (r: Rating) => setDoc(doc(db, "placeRatings", `${r.placeId}_${r.uid}`), { ...r, createdAt: Date.now() });
