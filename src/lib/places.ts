import { collection, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";

export type Place = { id: string; name: string; lat: number; lng: number; km: number; kind: "masjid" | "halal"; extra: string };
const km = (a: number, b: number, c: number, d: number) => { const R = 6371, r = Math.PI / 180, dl = (c - a) * r, dg = (d - b) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dg / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

/** Finds nearby masjids or halal food using OpenStreetMap data (no key needed). */
export async function findNearby(lat: number, lng: number, kind: "masjid" | "halal", radius = 4000): Promise<Place[]> {
  const f = kind === "masjid" ? `nwr(around:${radius},${lat},${lng})["amenity"="place_of_worship"]["religion"="muslim"];` : `nwr(around:${radius},${lat},${lng})["amenity"~"restaurant|fast_food|cafe"]["diet:halal"~"yes|only"];`;
  const body = `[out:json][timeout:20];(${f});out center 60;`;
  const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(body), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  if (!r.ok) throw new Error("Search is busy. Try again in a moment.");
  const j = await r.json();
  return (j.elements || []).map((e: any) => {
    const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon, t = e.tags || {};
    return { id: `${e.type}${e.id}`, name: t.name || t["name:en"] || (kind === "masjid" ? "Masjid" : "Halal restaurant"), lat: la, lng: lo, km: km(lat, lng, la, lo), kind, extra: [t.cuisine, t["addr:street"], t.opening_hours].filter(Boolean).join(" · ") };
  }).filter((p: Place) => p.lat && p.lng).sort((a: Place, b: Place) => a.km - b.km).slice(0, 40);
}
export type Rating = { placeId: string; uid: string; stars: number; text: string; name: string };
export async function getRatings(placeId: string): Promise<Rating[]> { return (await getDocs(query(collection(db, "placeRatings"), where("placeId", "==", placeId)))).docs.map((d) => d.data() as Rating); }
export const saveRating = (r: Rating) => setDoc(doc(db, "placeRatings", `${r.placeId}_${r.uid}`), { ...r, createdAt: Date.now() });
