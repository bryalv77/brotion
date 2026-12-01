import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { request } from "@/lib/api/client";
import { listAttachments, type AttachmentInfo } from "@/lib/api/attachments";
import { tokenStorage } from "@/lib/storage";
import type { AttachmentDTO, PageDTO } from "@notion-clone/shared";

/** Shape returned by expo-image-picker / expo-document-picker assets. */
export interface PickedAsset {
  uri: string;
  name: string;
  mimeType?: string;
}

async function appendAsset(
  form: FormData,
  key: string,
  asset: PickedAsset,
): Promise<void> {
  if (Platform.OS === "web") {
    // Expo web asset URIs are blob:/data: URLs — fetch them into a Blob.
    const res = await fetch(asset.uri);
    const blob = await res.blob();
    form.append(key, blob, asset.name);
  } else {
    // React Native's FormData understands the { uri, name, type } file shape.
    form.append(key, {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? "application/octet-stream",
    } as never);
  }
}

export async function uploadFile(
  asset: PickedAsset,
  opts?: { pageId?: string; blockId?: string },
): Promise<AttachmentDTO> {
  const form = new FormData();
  await appendAsset(form, "file", asset);
  if (opts?.pageId) form.append("page_id", opts.pageId);
  if (opts?.blockId) form.append("block_id", opts.blockId);
  const res = await request<{ attachment: AttachmentDTO }>("files", { method: "POST", body: form });
  return res.attachment;
}

export async function deleteAttachment(pageId: string, id: string): Promise<void> {
  await request<void>(`pages/${pageId}/attachments/${id}`, { method: "DELETE" });
}

const AUDIO_EXT_RE = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba)$/i;

export function isAudioAttachment(
  file: Pick<AttachmentInfo, "file_name" | "mime_type">,
): boolean {
  return (
    file.mime_type?.toLowerCase().startsWith("audio/") ||
    AUDIO_EXT_RE.test(file.file_name)
  );
}

/** Resolve an authenticated attachment to a playable local/blob URI. */
export async function resolvePlayableAttachmentUri(
  pageId: string,
  file: AttachmentInfo,
): Promise<{ uri: string; revoke?: () => void }> {
  // Refresh auth session if expired before fetching the raw binary URL.
  await listAttachments(pageId);

  if (Platform.OS === "web") {
    const res = await fetch(file.url, { credentials: "include" });
    if (!res.ok) throw new Error("Could not load the audio file.");
    const uri = URL.createObjectURL(await res.blob());
    return { uri, revoke: () => URL.revokeObjectURL(uri) };
  }

  const tokens = await tokenStorage.get();
  const safeName = `${file.id}_${file.file_name.replace(/[/\\?%*:|"<>#]/g, "_")}`;
  const target = new File(Paths.cache, safeName);
  const saved = await File.downloadFileAsync(file.url, target, {
    headers: tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {},
    idempotent: true,
  });
  return { uri: saved.uri };
}

/** Download an attachment: a browser download on web, the share sheet on native. */
export async function openAttachment(pageId: string, file: AttachmentInfo): Promise<void> {
  // The raw downloads below can't refresh an expired session; an API call first does.
  await listAttachments(pageId);

  if (Platform.OS === "web") {
    const res = await fetch(file.url, { credentials: "include" });
    if (!res.ok) throw new Error("Could not download the file.");
    const href = URL.createObjectURL(await res.blob());
    const link = document.createElement("a");
    link.href = href;
    link.download = file.file_name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 60_000);
    return;
  }

  const tokens = await tokenStorage.get();
  const target = new File(Paths.cache, file.file_name.replace(/[/\\?%*:|"<>#]/g, "_"));
  const saved = await File.downloadFileAsync(file.url, target, {
    headers: tokens ? { Authorization: `Bearer ${tokens.accessToken}` } : {},
    idempotent: true,
  });
  await Sharing.shareAsync(saved.uri);
}

export async function importFile(
  workspaceId: string,
  asset: PickedAsset,
  parentId?: string,
): Promise<PageDTO> {
  const form = new FormData();
  await appendAsset(form, "file", asset);
  if (parentId) form.append("parent_id", parentId);
  const res = await request<{ page: PageDTO }>(`workspaces/${workspaceId}/import`, {
    method: "POST",
    body: form,
  });
  return res.page;
}
