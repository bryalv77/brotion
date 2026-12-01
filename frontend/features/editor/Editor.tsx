import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Animated, Pressable, Text, View } from "react-native";
import type { BlockDTO, BlockType } from "@notion-clone/shared";
import { createBlock, deleteBlock, reorderBlock, updateBlock } from "@/lib/data/blocks";
import { qk, queryClient } from "@/lib/queryClient";
import { ErrorBanner } from "@/components/ui";
import { colors } from "@/lib/theme";
import { useToast } from "@/stores/toast";
import { BlockRow, isTextType, type BlockFormatBar } from "./BlockRow";
import type { BlockConversion } from "./SlashMenu";
import { blockToRuns, blockToText, makeBlock, richTextToContent, textToContent } from "./blocks";
import { useDebouncedCallback } from "./useBlockSync";
import { friendlyError } from "@/lib/friendlyError";

interface PendingUpdate {
  content: Record<string, unknown>;
  type?: BlockType;
}

let tempCounter = 0;
function tempId(): string {
  tempCounter += 1;
  return `temp-${Date.now()}-${tempCounter}`;
}

/** textToContent is deliberately loosely typed; at runtime it is a schema shape. */
function toDTOContent(content: Record<string, unknown>): BlockDTO["content"] {
  return content as unknown as BlockDTO["content"];
}

function optimisticBlock(
  id: string,
  pageId: string,
  type: BlockType,
  content: Record<string, unknown>,
  order: number,
): BlockDTO {
  const now = new Date().toISOString();
  return {
    id,
    page_id: pageId,
    parent_block_id: null,
    type,
    content: toDTOContent(content),
    order,
    created_at: now,
    updated_at: now,
  };
}

function BlinkingCursor() {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 0, useNativeDriver: true }),
        Animated.delay(530),
        Animated.timing(opacity, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(530),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View
      style={{
        width: 2,
        height: 24,
        borderRadius: 1,
        backgroundColor: colors.accent,
        opacity,
      }}
    />
  );
}

export interface EditorHandle {
  /** Add a paragraph at the end and focus it (no-op if one is already empty there). */
  appendParagraph: () => void;
  /** Focus the first text block, or create and focus a new paragraph if the page is empty. */
  focusFirstOrAppend: () => void;
}

export const Editor = forwardRef<
  EditorHandle,
  {
    pageId: string;
    initialBlocks: BlockDTO[];
    onFormatBarChange?: (blockId: string, bar: BlockFormatBar | null) => void;
  }
>(function Editor({ pageId, initialBlocks, onFormatBarChange }, ref) {
  const [blocks, setBlocks] = useState<BlockDTO[]>(() => initialBlocks);
  const blocksRef = useRef<BlockDTO[]>(initialBlocks);
  const dirtyRef = useRef<Map<string, PendingUpdate>>(new Map());
  // Preserve React keys across optimistic tempId -> persisted id swaps so focused inputs don't remount.
  const stableKeysRef = useRef<Map<string, string>>(new Map());
  const keyFor = (id: string) => stableKeysRef.current.get(id) ?? id;
  const [error, setError] = useState<string | null>(null);
  const showToast = useToast((s) => s.showToast);
  // Block that should grab keyboard focus when it mounts (the one just inserted).
  const [focusId, setFocusId] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [failedSave, setFailedSave] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  // A ref mirror lets every handler read the latest blocks without stale
  // closures or side effects inside a state updater.
  const setBlocksSafe = useCallback((next: BlockDTO[]) => {
    blocksRef.current = next;
    setBlocks(next);
  }, []);

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: qk.page(pageId) });
  }, [pageId]);

  const fail = useCallback(
    (err: unknown, fallback: string) => {
      setError(friendlyError(err, fallback));
      invalidate();
    },
    [invalidate],
  );

  /** Flush all queued text edits as PATCHes (one per dirty block). */
  const saveDirty = useCallback(() => {
    const dirty = dirtyRef.current;
    if (dirty.size === 0) return;
    dirtyRef.current = new Map();
    const saves = [...dirty].map(([id, update]) =>
      updateBlock(id, update)
        .then(() => invalidate())
        .catch((err: unknown) => {
          // Keep the unsaved edit so Retry can resend it (newer edits win).
          dirtyRef.current.set(id, { ...update, ...dirtyRef.current.get(id) });
          setFailedSave(true);
          fail(err, "Could not save block");
          throw err;
        }),
    );
    Promise.all(saves).then(
      () => {
        setFailedSave(false);
        setSaveState("saved");
      },
      () => setSaveState("idle"),
    );
  }, [invalidate, fail]);

  const debouncedSave = useDebouncedCallback(saveDirty, 600);

  const queueContent = useCallback(
    (id: string, content: Record<string, unknown>, type?: BlockType) => {
      const current = blocksRef.current;
      if (!current.some((b) => b.id === id)) return;
      setSaveState("saving");
      dirtyRef.current.set(id, {
        ...dirtyRef.current.get(id),
        content,
        ...(type !== undefined ? { type } : {}),
      });
      setBlocksSafe(
        current.map((b) =>
          b.id === id
            ? { ...b, content: toDTOContent(content), ...(type !== undefined ? { type } : {}) }
            : b,
        ),
      );
    },
    [setBlocksSafe],
  );

  const handleChangeText = useCallback(
    (id: string, text: string) => {
      const block = blocksRef.current.find((b) => b.id === id);
      if (!block) return;
      queueContent(id, textToContent(block.type, text, block));
      debouncedSave();
    },
    [queueContent, debouncedSave],
  );

  const handleChangeContent = useCallback(
    (id: string, content: Record<string, unknown>) => {
      queueContent(id, content);
      debouncedSave();
    },
    [queueContent, debouncedSave],
  );

  /** Insert an empty block of `type` after `afterId`, or at the end when omitted. */
  const insertBlock = useCallback(
    (type: BlockType = "paragraph", afterId?: string) => {
      debouncedSave.flush();
      const current = blocksRef.current;
      const index = afterId ? current.findIndex((b) => b.id === afterId) : current.length - 1;
      const anchor = afterId && index >= 0 ? current[index] : undefined;
      const canAnchor = Boolean(anchor && anchor.parent_block_id === null && anchor.type !== "table_row");
      const order = anchor
        ? anchor.order + 0.5
        : current.length > 0
          ? current[current.length - 1].order + 1
          : 1;

      const id = tempId();
      stableKeysRef.current.set(id, id);
      const createdShape = makeBlock(type);
      setFocusId(id);
      setFocusNonce((n) => n + 1);
      setBlocksSafe([
        ...current.slice(0, index + 1),
        optimisticBlock(
          id,
          pageId,
          type,
          createdShape.content as Record<string, unknown>,
          order,
        ),
        ...current.slice(index + 1),
      ]);

      void createBlock(pageId, {
        type,
        content: createdShape.content as Record<string, unknown>,
        ...(canAnchor && anchor ? { after_id: anchor.id } : {}),
      })
        .then((created) => {
          // Keep the same React key so the focused TextInput stays mounted and the cursor never drops.
          const stableKey = stableKeysRef.current.get(id) ?? id;
          stableKeysRef.current.set(created.id, stableKey);
          stableKeysRef.current.delete(id);

          // Keep anything the user typed into the optimistic temp block: it
          // was keyed by the temp id, so carry it over to the real block and
          // queue a PATCH for the created row.
          const local = blocksRef.current.find((b) => b.id === id);
          const pending = dirtyRef.current.get(id);
          const finalBlock = pending && local ? { ...created, content: local.content } : created;
          setBlocksSafe(blocksRef.current.map((b) => (b.id === id ? finalBlock : b)));
          setFocusId((f) => (f === id ? created.id : f));
          if (pending) {
            dirtyRef.current.delete(id);
            dirtyRef.current.set(created.id, pending);
            debouncedSave();
          }
          invalidate();
        })
        .catch((err: unknown) => fail(err, "Could not add block"));
    },
    [pageId, debouncedSave, setBlocksSafe, invalidate, fail],
  );

  /** Insert an empty paragraph after `afterId`, or at the end when omitted. */
  const insertParagraph = useCallback(
    (afterId?: string) => insertBlock("paragraph", afterId),
    [insertBlock],
  );

  const handleDelete = useCallback(
    (id: string) => {
      debouncedSave.flush();
      dirtyRef.current.delete(id);
      const current = blocksRef.current;
      const removed = current.find((b) => b.id === id);
      const previous = removed ? current[current.indexOf(removed) - 1] : undefined;
      setBlocksSafe(current.filter((b) => b.id !== id));
      void deleteBlock(id)
        .then(() => {
          invalidate();
          if (!removed) return;
          showToast("Block deleted", "info", {
            label: "Undo",
            onPress: () => {
              // Restore as a new block at the same position; the old id is gone.
              void createBlock(pageId, {
                type: removed.type,
                content: removed.content as unknown as Record<string, unknown>,
                ...(previous && previous.parent_block_id === null ? { after_id: previous.id } : {}),
              })
                .then(() => invalidate())
                .catch((err: unknown) => fail(err, "Could not restore block"));
            },
          });
        })
        .catch((err: unknown) => fail(err, "Could not delete block"));
    },
    [pageId, debouncedSave, setBlocksSafe, invalidate, fail, showToast],
  );

  const handleConvert = useCallback(
    (id: string, conversion: BlockConversion) => {
      debouncedSave.flush();
      const current = blocksRef.current;
      const index = current.findIndex((b) => b.id === id);
      if (index < 0) return;
      const block = current[index];
      const runs = blockToRuns(block);

      let content: Record<string, unknown>;
      switch (conversion.type) {
        case "image": {
          content = richTextToContent("image", runs, block);
          if (conversion.extras?.url !== undefined) content.url = conversion.extras.url;
          break;
        }
        case "page_ref": {
          content = richTextToContent("page_ref", runs, block);
          if (conversion.extras?.pageId !== undefined) content.page_id = conversion.extras.pageId;
          if (conversion.extras?.title !== undefined) content.title = conversion.extras.title;
          break;
        }
        case "database": {
          content = { type: "database", database_id: conversion.extras?.databaseId ?? "" };
          break;
        }
        default:
          content = richTextToContent(conversion.type, runs, block);
      }

      if (conversion.type === "page_ref" || conversion.type === "database") {
        // Backend's PATCH type enum omits `page_ref`, so recreate the row in
        // place (create supports it) and then remove the original.
        const prev = index > 0 ? current[index - 1] : undefined;
        const next = index < current.length - 1 ? current[index + 1] : undefined;
        const anchor: Record<string, unknown> =
          prev && prev.parent_block_id === null && prev.type !== "table_row"
            ? { after_id: prev.id }
            : next && next.parent_block_id === null && next.type !== "table_row"
              ? { before_id: next.id }
              : {};
        const temp = tempId();
        setBlocksSafe([
          ...current.slice(0, index),
          optimisticBlock(temp, pageId, conversion.type, content, block.order),
          ...current.slice(index + 1),
        ]);
        void createBlock(pageId, { type: conversion.type, content, ...anchor })
          .then(async (created) => {
            setBlocksSafe(blocksRef.current.map((b) => (b.id === temp ? created : b)));
            await deleteBlock(id);
            invalidate();
          })
          .catch((err: unknown) => fail(err, "Could not convert block"));
        return;
      }

      const newType = conversion.type;
      dirtyRef.current.delete(id);
      setBlocksSafe(
        current.map((b) =>
          b.id === id
            ? { ...b, type: newType, content: toDTOContent(content) }
            : b,
        ),
      );
      void updateBlock(id, { type: newType, content })
        .then(() => invalidate())
        .catch((err: unknown) => fail(err, "Could not convert block"));
    },
    [pageId, debouncedSave, setBlocksSafe, invalidate, fail],
  );

  /** Drag-and-drop: move block `id` just before/after block `targetId`. */
  const handleMove = useCallback(
    (id: string, targetId: string, pos: "before" | "after") => {
      if (id === targetId || id.startsWith("temp-") || targetId.startsWith("temp-")) return;
      debouncedSave.flush();
      const current = blocksRef.current;
      const moving = current.find((b) => b.id === id);
      if (!moving) return;
      const rest = current.filter((b) => b.id !== id);
      const top = rest.filter((b) => b.parent_block_id === null && b.type !== "table_row");
      const ti = top.findIndex((b) => b.id === targetId);
      if (ti < 0) return;
      const prev = top[pos === "before" ? ti - 1 : ti];
      const next = top[pos === "before" ? ti : ti + 1];
      const order =
        prev && next ? (prev.order + next.order) / 2 : next ? next.order - 0.5 : prev ? prev.order + 1 : moving.order;
      const at = rest.findIndex((b) => b.id === targetId) + (pos === "before" ? 0 : 1);
      setBlocksSafe([...rest.slice(0, at), { ...moving, order }, ...rest.slice(at)]);
      void reorderBlock(pageId, {
        block_id: id,
        ...(prev ? { after_id: prev.id } : {}),
        ...(next ? { before_id: next.id } : {}),
      })
        .then(() => invalidate())
        .catch((err: unknown) => fail(err, "Could not move block"));
    },
    [pageId, debouncedSave, setBlocksSafe, invalidate, fail],
  );

  useImperativeHandle(
    ref,
    () => ({
      appendParagraph: () => {
        const last = blocksRef.current[blocksRef.current.length - 1];
        // Don't pile up empty paragraphs; focus the existing one instead.
        if (last?.type === "paragraph" && blockToText(last) === "") {
          setFocusId(last.id);
          setFocusNonce((n) => n + 1);
          return;
        }
        insertParagraph();
      },
      focusFirstOrAppend: () => {
        const firstText = blocksRef.current.find((b) => isTextType(b.type));
        if (firstText) {
          setFocusId(firstText.id);
          setFocusNonce((n) => n + 1);
          return;
        }
        insertParagraph();
      },
    }),
    [insertParagraph],
  );

  // table_row blocks are rendered inside their parent table, never as rows.
  const topLevel = blocks.filter((b) => b.type !== "table_row");
  let numbered = 0;
  const rows = topLevel.map((block) => {
    const startIndex = block.type === "numbered_list_item" ? numbered + 1 : 0;
    if (block.type === "numbered_list_item") {
      const count =
        block.content.type === "numbered_list_item" &&
        Array.isArray(block.content.items) &&
        block.content.items.length > 0
          ? block.content.items.length
          : 1;
      numbered += count;
    } else {
      numbered = 0;
    }
    return {
      block,
      listIndex: startIndex,
      tableRows: blocks.filter(
        (r) => r.type === "table_row" && r.parent_block_id === block.id,
      ),
    };
  });

  return (
    <View className="bg-surface">
      {saveState !== "idle" ? (
        <Text
          accessibilityLiveRegion="polite"
          className="pb-2 text-right text-xs text-inkLight"
        >
          {saveState === "saving" ? "Saving…" : "Saved"}
        </Text>
      ) : null}

      {error ? (
        <Pressable
          onPress={() => setError(null)}
          accessibilityRole="button"
          accessibilityLabel="Dismiss error"
        >
          <ErrorBanner message={error} />
        </Pressable>
      ) : null}
      {error && failedSave ? (
        <Pressable
          onPress={() => {
            setError(null);
            saveDirty();
          }}
          accessibilityRole="button"
          hitSlop={12}
          className="mb-2 min-h-11 justify-center self-start"
        >
          <Text className="text-sm font-medium text-accent">Retry saving</Text>
        </Pressable>
      ) : null}

      {rows.length === 0 ? (
        <View className="gap-3 py-2">
          <Pressable
            onPress={() => insertParagraph()}
            accessibilityRole="button"
            accessibilityLabel="Click here to start writing"
            className="flex-row items-center gap-2 rounded-lg border border-dashed border-border px-3.5 py-4 active:bg-surface-hover"
          >
            <BlinkingCursor />
            <Text className="text-[19px] text-inkLight">Click here to start writing</Text>
          </Pressable>
          <View className="flex-row flex-wrap items-center gap-2">
            {(
              [
                { label: "Heading", type: "heading1" },
                { label: "To-do", type: "todo" },
                { label: "Bullet list", type: "bulleted_list_item" },
              ] as const
            ).map((starter) => (
              <Pressable
                key={starter.type}
                onPress={() => insertBlock(starter.type)}
                accessibilityRole="button"
                className="rounded-md bg-surface-hover px-3 py-1.5 active:bg-surface-active"
              >
                <Text className="text-sm text-inkLight">+ {starter.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {rows.map(({ block, listIndex, tableRows }) => (
        <BlockRow
          key={keyFor(block.id)}
          block={block}
          listIndex={listIndex}
          tableRows={tableRows}
          onChangeText={handleChangeText}
          onChangeContent={handleChangeContent}
          onAddBelow={insertParagraph}
          onDelete={handleDelete}
          onConvert={handleConvert}
          onMove={handleMove}
          onFormatBarChange={onFormatBarChange}
          autoFocus={block.id === focusId}
          focusNonce={focusNonce}
        />
      ))}
    </View>
  );
});
