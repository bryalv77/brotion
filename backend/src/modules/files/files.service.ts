import { getPrisma } from "../../prisma/client.js";
import { env } from "../../config/env.js";
import { toAttachmentDTO } from "./files.dto.js";
import { getAccessiblePage } from "../auth/permissions.service.js";
import { notFound, tooLarge } from "../../utils/errors.js";

/** Minimal object-store surface: Cloudflare R2 in production, a disk folder in Node. */
export interface FileBucket {
  put(key: string, bytes: Uint8Array): Promise<unknown>;
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
  delete(key: string): Promise<unknown>;
}

/** Types served with their real MIME type; any other upload is served as a generic binary. */
const KNOWN_TYPES = new Map<string, string>([
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".gif", "image/gif"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".pdf", "application/pdf"],
  [".md", "text/markdown"],
  [".markdown", "text/markdown"],
  [".txt", "text/plain"],
  [".docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  [".xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  [".xls", "application/vnd.ms-excel"],
  [".mp3", "audio/mpeg"],
  [".m4a", "audio/mp4"],
  [".aac", "audio/aac"],
  [".wav", "audio/wav"],
  [".ogg", "audio/ogg"],
  [".oga", "audio/ogg"],
  [".opus", "audio/opus"],
  [".flac", "audio/flac"],
  [".weba", "audio/webm"],
  [".webm", "audio/webm"],
]);

/** Storage keys are a uuid plus a safe extension; anything else could be a path traversal. */
export const isValidStorageKey = (key: string): boolean => /^[A-Za-z0-9-]+\.[A-Za-z0-9]+$/.test(key);

const extOf = (name: string): string => {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx).toLowerCase() : "";
};

/** Extension for a storage key; names without a plain one fall back to ".bin". */
const storageExt = (name: string): string => {
  const ext = extOf(name);
  return /^\.[a-z0-9]{1,16}$/.test(ext) ? ext : ".bin";
};

/** Response headers for a stored file. Only passive types may render in the browser. */
export function fileHeaders(key: string, fileName: string): Record<string, string> {
  const mime = mimeForKey(key);
  // SVG can carry scripts, so it must never open as a page on the API's origin.
  const inline =
    mime === "application/pdf" ||
    mime.startsWith("audio/") ||
    (mime.startsWith("image/") && mime !== "image/svg+xml");
  return {
    "Content-Type": mime,
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private",
  };
}

/** MIME type for a stored file, derived from its key's extension. */
const mimeForKey = (key: string): string =>
  KNOWN_TYPES.get(extOf(key)) ?? "application/octet-stream";

export interface UploadInput {
  file: File;
  userId: string;
  origin: string;
  pageId?: string;
  blockId?: string;
}

/** Validate + persist an upload, returning the attachment DTO. */
export async function storeUpload(bucket: FileBucket, input: UploadInput) {
  const { file } = input;
  if (file.size > env.MAX_UPLOAD_BYTES) throw tooLarge();
  const ext = storageExt(file.name);
  const storageKey = `${crypto.randomUUID()}${ext}`;
  await bucket.put(storageKey, new Uint8Array(await file.arrayBuffer()));

  const attachment = await getPrisma().attachment.create({
    data: {
      user_id: input.userId,
      page_id: input.pageId ?? null,
      block_id: input.blockId ?? null,
      file_name: file.name,
      mime_type: file.type || mimeForKey(ext),
      size_bytes: file.size,
      storage_key: storageKey,
      // Absolute: the web app and the API live on different origins.
      url: `${input.origin}/api/v1/files/${storageKey}`,
    },
  });
  return toAttachmentDTO(attachment);
}

/** Load a stored file the user may view. Throws 404 when missing, 403 without page access. */
export async function readUpload(bucket: FileBucket, key: string, userId: string) {
  if (!isValidStorageKey(key)) throw notFound("File not found.");
  const attachment = await getPrisma().attachment.findFirst({ where: { storage_key: key } });
  if (!attachment) throw notFound("File not found.");

  // shortcut: files with no page (imported images) or whose page was purged (duplicates may still
  // show them) stay readable by any signed-in user with the link; tighten once they record a workspace.
  const pageId = attachment.page_id;
  if (pageId && (await getPrisma().page.count({ where: { id: pageId } }))) {
    await getAccessiblePage(pageId, userId, { includeDeleted: true });
  }

  const object = await bucket.get(key);
  if (!object) throw notFound("File not found.");
  return { bytes: await object.arrayBuffer(), headers: fileHeaders(key, attachment.file_name) };
}

export async function deleteAttachment(
  bucket: FileBucket,
  pageId: string,
  attachmentId: string,
  userId: string,
): Promise<void> {
  await getAccessiblePage(pageId, userId, { minAccess: "EDITOR" });
  const attachment = await getPrisma().attachment.findFirst({
    where: { id: attachmentId, page_id: pageId },
  });
  if (!attachment) throw notFound("Attachment not found.");
  // Row first: a failed bucket delete leaves a hidden orphan, not a broken attachment.
  await getPrisma().attachment.delete({ where: { id: attachment.id } });
  await bucket.delete(attachment.storage_key);
}
