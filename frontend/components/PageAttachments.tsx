import { useState } from "react";
import { Pressable, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react-native";
import { deleteAttachment, isAudioAttachment, openAttachment, uploadFile } from "@/lib/api/uploads";
import { listAttachments, type AttachmentInfo } from "@/lib/data/attachments";
import { friendlyError } from "@/lib/friendlyError";
import { qk } from "@/lib/queryClient";
import { useSession } from "@/lib/session";
import { colors } from "@/lib/theme";
import { useToast } from "@/stores/toast";
import { AudioPlayerCard } from "@/components/AudioPlayerCard";
import { ThemedModal } from "@/components/ThemedModal";
import { Button, H2, Muted } from "@/components/ui";

export function PageAttachments({ pageId }: { pageId: string }) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  // Uploads need the API; guests have no file store.
  const signedIn = useSession((s) => s.mode === "user");
  const [removing, setRemoving] = useState<AttachmentInfo | null>(null);

  const { data: attachments = [] } = useQuery({
    queryKey: qk.attachments(pageId),
    queryFn: () => listAttachments(pageId),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: qk.attachments(pageId) });

  const attach = useMutation({
    mutationFn: async (type?: string) => {
      const res = await DocumentPicker.getDocumentAsync({
        base64: false,
        copyToCacheDirectory: true,
        ...(type ? { type } : {}),
      });
      if (!res.canceled) await uploadFile(res.assets[0], { pageId });
    },
    onSuccess: refresh,
    onError: (e) => showToast(friendlyError(e, "Upload failed")),
  });
  const open = useMutation({
    mutationFn: (file: AttachmentInfo) => openAttachment(pageId, file),
    onError: (e) => showToast(friendlyError(e, "Could not open the file")),
  });
  const remove = useMutation({
    mutationFn: (file: AttachmentInfo) => deleteAttachment(pageId, file.id),
    onSuccess: () => setRemoving(null),
    onError: (e) => showToast(friendlyError(e, "Delete failed")),
    onSettled: refresh,
  });

  if (!signedIn && attachments.length === 0) return null;

  return (
    <View className="mt-6 gap-2">
      {attachments.length > 0 ? <H2>Attachments</H2> : null}
      {attachments.map((file) =>
        isAudioAttachment(file) ? (
          <AudioPlayerCard
            key={file.id}
            pageId={pageId}
            file={file}
            signedIn={signedIn}
            onOpen={() => open.mutate(file)}
            onDelete={() => setRemoving(file)}
          />
        ) : (
          <View key={file.id} className="flex-row items-center rounded-lg border border-border">
            <Pressable
              onPress={() => open.mutate(file)}
              disabled={open.isPending}
              accessibilityRole="button"
              accessibilityLabel={`Open ${file.file_name}`}
              className="flex-1 flex-row items-center px-3 py-2.5"
            >
              <Muted className="flex-1 text-base text-ink">{file.file_name}</Muted>
              <Muted className="ml-2 text-xs">
                {open.isPending && open.variables?.id === file.id
                  ? "Opening…"
                  : `${Math.ceil(file.size_bytes / 1024)} KB`}
              </Muted>
            </Pressable>
            {signedIn ? (
              <Pressable
                onPress={() => setRemoving(file)}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${file.file_name}`}
                hitSlop={8}
                className="px-3 py-2"
              >
                <Trash2 size={16} strokeWidth={1.5} color={colors.inkLight} />
              </Pressable>
            ) : null}
          </View>
        ),
      )}
      {signedIn ? (
        <View className="flex-row flex-wrap items-center gap-2">
          <Button
            title="Attach file"
            variant="secondary"
            loading={attach.isPending && !attach.variables}
            disabled={attach.isPending}
            onPress={() => attach.mutate(undefined)}
          />
          <Button
            title="Attach audio"
            variant="secondary"
            loading={attach.isPending && attach.variables === "audio/*"}
            disabled={attach.isPending}
            onPress={() => attach.mutate("audio/*")}
          />
        </View>
      ) : null}

      <ThemedModal visible={!!removing} animationType="fade" transparent onRequestClose={() => setRemoving(null)}>
        <Pressable className="flex-1 justify-end bg-black/40" onPress={() => setRemoving(null)}>
          <Pressable
            className="mx-auto w-full max-w-lg gap-3 rounded-t-2xl bg-surface p-5 pb-8"
            onPress={(e) => e.stopPropagation()}
          >
            <H2>Delete this file?</H2>
            <Muted>{`${removing?.file_name ?? ""} will be permanently deleted.`}</Muted>
            <Button
              title="Delete"
              variant="danger"
              loading={remove.isPending}
              onPress={() => removing && remove.mutate(removing)}
            />
            <Button title="Cancel" variant="ghost" onPress={() => setRemoving(null)} />
          </Pressable>
        </Pressable>
      </ThemedModal>
    </View>
  );
}
