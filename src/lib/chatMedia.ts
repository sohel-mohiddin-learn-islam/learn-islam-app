import { uploadImage, uploadRaw, uploadVideo } from "./posts";

export type ChatMedia = { kind: "image" | "video" | "audio" | "file"; url: string; name: string; size: number; mime: string };

const LIMIT_MB = { image: 20, video: 100, audio: 50, file: 25 } as const;

export function kindOf(f: File): ChatMedia["kind"] {
  if (f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name)) return "image";
  if (f.type.startsWith("video/") || /\.(mp4|mov|webm|mkv|3gp)$/i.test(f.name)) return "video";
  if (f.type.startsWith("audio/") || /\.(mp3|m4a|wav|aac|ogg|opus)$/i.test(f.name)) return "audio";
  return "file";
}

export const mediaLabel = (kind: ChatMedia["kind"], name: string, once?: boolean) =>
  once ? `🔒 ${kind === "image" ? "Photo" : "Video"} (view once)` : kind === "image" ? "📷 Photo" : kind === "video" ? "🎬 Video" : kind === "audio" ? "🎵 Audio" : `📄 ${name}`;

export async function uploadChatFile(f: File, onProgress?: (p: number) => void): Promise<ChatMedia> {
  const kind = kindOf(f);
  if (f.size > LIMIT_MB[kind] * 1048576) throw new Error(`That ${kind} is too big. The limit is ${LIMIT_MB[kind]} MB.`);
  const url = kind === "image" ? await uploadImage(f) : kind === "file" ? await uploadRaw(f, onProgress) : await uploadVideo(f, "", onProgress);
  return { kind, url, name: f.name.slice(0, 80), size: f.size, mime: f.type || "" };
}
