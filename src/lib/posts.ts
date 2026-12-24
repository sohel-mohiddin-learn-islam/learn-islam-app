import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";

import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { getPrefs } from "./prefs";

import { auth, db } from "./firebase";

const CLOUDINARY_CLOUD_NAME = "mpyzgv8c";
const CLOUDINARY_UPLOAD_PRESET = "learn_islam_reels";

const CHUNK_SIZE = 6 * 1024 * 1024; // Cloudinary now requires every piece except the last to be larger than 5 MB; files under 6 MB go up in one piece

function withTimeout<T>(p: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(message)), ms);
    p.then(
      (v) => { clearTimeout(t); resolve(v); },
      (e) => { clearTimeout(t); reject(e); }
    );
  });
}

type ProgressFn = (percent: number) => void;

function sendChunk(
  url: string,
  blob: Blob,
  fileName: string,
  uploadId: string,
  start: number,
  end: number,
  total: number,
  onBytes: (loaded: number) => void
): Promise<any> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", blob, fileName);
    form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.setRequestHeader("X-Unique-Upload-Id", uploadId);
    xhr.setRequestHeader("Content-Range", `bytes ${start}-${end - 1}/${total}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onBytes(e.loaded);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText));
        } catch {
          resolve({});
        }
      } else {
        console.error("Cloudinary chunk failed:", xhr.status, xhr.responseText);
        let why = "";
        try { why = JSON.parse(xhr.responseText)?.error?.message || ""; } catch { /* ignore */ }
        const e: Error & { fatal?: boolean } = new Error(`Cloudinary upload failed (${xhr.status})${why ? ": " + why : "."}`);
        // a 4xx answer (other than "too many requests"/timeout) will never succeed on retry
        e.fatal = xhr.status >= 400 && xhr.status < 500 && xhr.status !== 408 && xhr.status !== 429;
        reject(e);
      }
    };
    xhr.timeout = 2 * 60 * 1000;
    xhr.onerror = () => reject(new Error("Network error while uploading. Check your internet and try again."));
    xhr.ontimeout = () => reject(new Error("Upload timed out."));
    xhr.send(form);
  });
}

async function chunkedUpload(
  file: File | Blob,
  fileName: string,
  resource: "video" | "image" | "raw",
  onProgress?: ProgressFn
): Promise<any> {
  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resource}/upload`;
  const total = file.size;
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let last: any = {};

  for (let start = 0; start < total; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE, total);
    const piece = file.slice(start, end);

    let attempt = 0;
    for (;;) {
      try {
        last = await sendChunk(url, piece, fileName, uploadId, start, end, total, (loaded) => {
          onProgress?.(Math.min(99, Math.round(((start + loaded) / total) * 100)));
        });
        break;
      } catch (err) {
        attempt += 1;
        if (attempt >= 8 || (err as { fatal?: boolean })?.fatal) throw err;
        // wait for the connection to come back (up to ~20 s), then resend just this piece
        for (let w = 0; w < 20 && typeof navigator !== "undefined" && navigator.onLine === false; w++) await new Promise((r) => setTimeout(r, 1000));
        await new Promise((r) => setTimeout(r, Math.min(1500 * attempt, 8000)));
      }
    }
  }

  onProgress?.(100);
  return last;
}

/** Uploads a book or document (PDF, EPUB, Word, text…) and returns its link. */
export async function uploadDocument(file: File, onProgress?: ProgressFn): Promise<string> {
  const data = await chunkedUpload(file, file.name || "book.pdf", "raw", onProgress);
  if (!data.secure_url) throw new Error("The file could not be uploaded.");
  return data.secure_url;
}

export async function uploadVideo(
  file: File,
  userId: string,
  onProgress?: ProgressFn
): Promise<string> {
  void userId;
  const data = await chunkedUpload(file, file.name || "reel.mp4", "video", onProgress);

  if (!data.secure_url) {
    console.error("Cloudinary response:", data);
    throw new Error("Cloudinary did not return a video URL.");
  }

  return data.secure_url;
}

/** Uploads a short voice recording (homework, Quran recitation) and returns its link. */
export async function uploadAudio(blob: Blob): Promise<string> {
  const data = await chunkedUpload(blob, "recording.webm", "video");
  if (!data.secure_url) throw new Error("The recording could not be uploaded.");
  return data.secure_url;
}

/** Uploads a picture (profile photo) and returns its URL. */
export async function uploadImage(blob: Blob): Promise<string> {
  const data = await chunkedUpload(blob, "photo.jpg", "image");
  if (!data.secure_url) throw new Error("Cloudinary did not return an image URL.");
  return data.secure_url;
}

/** Uploads a picture to use as the reel thumbnail. Returns null if it fails (a frame of the video is used instead). */
export async function uploadThumbnail(blob: Blob): Promise<string | null> {
  try {
    const data = await chunkedUpload(blob, "thumbnail.jpg", "image");
    return data.secure_url || null;
  } catch (err) {
    console.error("Thumbnail upload failed:", err);
    return null;
  }
}

/** Picture of the first second of a Cloudinary video (works for every post, old and new). */
export function autoThumbnailUrl(videoUrl: string): string | undefined {
  if (!videoUrl.includes("/video/upload/")) return undefined;
  return videoUrl
    .replace("/video/upload/", "/video/upload/so_1,w_480,h_720,c_fill,f_jpg/")
    .replace(/\.[a-zA-Z0-9]+(\?.*)?$/, ".jpg");
}

export function postThumbnail(post: { thumbnailUrl?: string | null; videoUrl?: string }): string | undefined {
  return post.thumbnailUrl || (post.videoUrl ? autoThumbnailUrl(post.videoUrl) : undefined);
}

/** Phone-friendly copy of a Cloudinary video (H.264, max 720p) so long/4K reels play smoothly. */
/** Slow mobile network or the phone's own data-saver switch: reels are sent in a smaller size automatically. */
function slowNetwork(): boolean {
  try { const c = (navigator as any).connection; return !!c && (!!c.saveData || ["slow-2g", "2g", "3g"].includes(c.effectiveType)); } catch { return false; }
}
export function optimizedVideoUrl(videoUrl: string, trim?: { s?: number; e?: number }): string {
  if (!videoUrl.includes("/video/upload/")) return videoUrl;
  const width = getPrefs().dataSaver || slowNetwork() ? 480 : 720;
  const cut = trim && (trim.s || trim.e) ? `${trim.s ? `so_${Math.round(trim.s)},` : ""}${trim.e ? `eo_${Math.round(trim.e)},` : ""}` : "";
  return videoUrl.replace("/video/upload/", `/video/upload/${cut}f_mp4,vc_h264,q_auto,w_${width},c_limit/`);
}

const FIRESTORE_DATABASES = ["default", "(default)"];
const firestoreRest = (database: string) =>
  `https://firestore.googleapis.com/v1/projects/learn-islam-891c3/databases/${encodeURIComponent(database)}/documents`;

/** Extra Instagram-style options saved on a post. */
export type PostExtra = {
  audience?: "everyone" | "followers";
  location?: string;
  link?: string;
  audioName?: string;
  aiLabel?: boolean;
  hideLikes?: boolean;
  hideShares?: boolean;
  commentsOff?: boolean;
  tagged?: { uid: string; name: string }[];
  naat?: { title: string; url: string } | null;
  publishAt?: number | null;
  trimStart?: number;
  trimEnd?: number;
  overlayText?: string;
  overlayPos?: "top" | "middle" | "bottom";
  sensitive?: boolean;
  subs?: { t: number; x: string }[];
  pinnedCommentId?: string;
};

const fsValue = (v: any): any => {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return { integerValue: String(Math.round(v)) };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(fsValue) } };
  if (typeof v === "object") return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fsValue(x)])) } };
  return { stringValue: String(v) };
};
const cleanExtra = (e?: PostExtra) => Object.fromEntries(Object.entries(e || {}).filter(([, v]) => v !== undefined && v !== "" && v !== false && !(Array.isArray(v) && !v.length) && v !== null));

const str = (v: string | null | undefined) => (v ? { stringValue: v } : { nullValue: null });

/**
 * Inside the Android app the web view's own Firestore connection can hang on some networks,
 * so the post is saved over the phone's native HTTP stack instead (same idea as the old native plugin).
 */
async function createPostNative(params: {
  userId: string;
  userName: string;
  userPhoto: string | null;
  caption: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  extra?: PostExtra;
}) {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  const token = await user.getIdToken();

  const body = {
    fields: {
      userId: str(params.userId),
      userName: str(params.userName),
      userPhoto: str(params.userPhoto),
      caption: { stringValue: params.caption || "" },
      videoUrl: str(params.videoUrl),
      thumbnailUrl: str(params.thumbnailUrl),
      createdAt: { timestampValue: new Date().toISOString() },
      likesCount: { integerValue: "0" },
      commentsCount: { integerValue: "0" },
      ...Object.fromEntries(Object.entries(cleanExtra(params.extra)).map(([k, v]) => [k, fsValue(v)])),
    },
  };

  let res: any = null;
  const tried: string[] = [];
  for (const database of FIRESTORE_DATABASES) {
    res = await CapacitorHttp.post({
      url: `${firestoreRest(database)}/posts`,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      data: body,
      connectTimeout: 30000,
      readTimeout: 30000,
    });
    if (res.status >= 200 && res.status < 300) break;
    tried.push(`${database}: ${res.status}`);
    if (res.status !== 404) break; // only a missing database name is worth retrying
  }

  if (res.status < 200 || res.status >= 300) {
    const detail = typeof res.data === "string" ? res.data : JSON.stringify(res.data);
    throw new Error(`Could not save the post [${tried.join(", ")}] ${detail.slice(0, 180)}`);
  }
  const name: string = res.data?.name || "";
  return name.split("/").pop() || "";
}

export async function createPost(params: {
  userId: string;
  userName: string;
  userPhoto: string | null;
  caption: string;
  videoUrl: string;
  thumbnailUrl?: string | null;
  extra?: PostExtra;
}) {
  const thumbnailUrl = params.thumbnailUrl || autoThumbnailUrl(params.videoUrl) || null;

  if (Capacitor.isNativePlatform()) {
    return createPostNative({ ...params, thumbnailUrl });
  }

  const docRef = await withTimeout(
    addDoc(collection(db, "posts"), {
      userId: params.userId,
      userName: params.userName,
      userPhoto: params.userPhoto,
      caption: params.caption,
      videoUrl: params.videoUrl,
      thumbnailUrl,
      createdAt: serverTimestamp(),
      likesCount: 0,
      commentsCount: 0,
      ...cleanExtra(params.extra),
    }),
    60000,
    "Could not save the post (the database did not answer in 60 seconds)."
  );

  return docRef.id;
}

/** The newest posts. Limited so the app never downloads every post ever made (this keeps it fast and saves database reads). */
export async function getPosts(max = 150) {
  const postsQuery = query(
    collection(db, "posts"),
    orderBy("createdAt", "desc"),
    limit(max)
  );

  const snapshot = await getDocs(postsQuery);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

/** One person's posts, asked from the database directly (not by filtering everything). */
export async function getUserPosts(userId: string) {
  const snapshot = await getDocs(query(collection(db, "posts"), where("userId", "==", userId), limit(300)));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
}

/** Specific posts by id (saved posts, collections). Missing or deleted posts are skipped. */
export async function getPostsByIds(ids: string[]) {
  const list = Array.from(new Set(ids)).slice(0, 120);
  const docs = await Promise.all(list.map((id) => getDoc(doc(db, "posts", id)).catch(() => null)));
  return docs.filter((d) => d && d.exists()).map((d: any) => ({ id: d.id, ...d.data() }));
}

export async function deletePost(
  postId: string,
  userId: string,
  videoUrl?: string
) {
  void videoUrl;
  const postRef = doc(db, "posts", postId);
  const snapshot = await getDoc(postRef);

  if (!snapshot.exists()) {
    throw new Error("Post not found.");
  }

  const post = snapshot.data();

  if (post.userId !== userId) {
    throw new Error("You can only delete your own posts.");
  }

  await deleteDoc(postRef);
}

/** Hide a post from the profile and feed (or bring it back) without deleting it. */
export async function setArchived(postId: string, archived: boolean) {
  await updateDoc(doc(db, "posts", postId), { archived });
}

/** Any other file (PDF, Word, zip…) — stored as a raw file. */
export async function uploadRaw(file: File, onProgress?: ProgressFn): Promise<string> {
  const data = await chunkedUpload(file, file.name || "file", "raw", onProgress);
  if (!data.secure_url) throw new Error("Could not upload the file.");
  return data.secure_url;
}
