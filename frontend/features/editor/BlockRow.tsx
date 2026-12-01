import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  Animated,
  Dimensions,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import * as Haptics from "expo-haptics";
import type { BlockDTO, RichText, TextMark } from "@notion-clone/shared";
import { colors } from "@/lib/theme";
import { DatabaseView } from "@/components/DatabaseView";
import { PageRefCard } from "./PageRefCard";
import {
  blockToRuns,
  getListItems,
  getTodoItems,
  listItemsToContent,
  makeItemId,
  richTextToContent,
  richTextToPlainText,
  textRun,
  todoItemsToContent,
  type EditableRowItem,
} from "./blocks";
import {
  activeMarksInRange,
  plainTextOf,
  splitRunsAt,
  splitRunsByNewline,
  toggleMarkInRange,
} from "./richText";
import { FormatToolbar } from "./FormatToolbar";
import { RichTextInput } from "./RichTextInput";
import type {
  RichTextInputHandle,
  RichTextInputMetrics,
  TextSelection,
} from "./RichTextInput.types";
import { SlashMenu, type BlockConversion } from "./SlashMenu";
import {
  GripVertical,
  Lightbulb,
  Minus,
  MoreHorizontal,
  Square,
  SquareCheck,
} from "lucide-react-native";

export interface BlockFormatBar {
  activeMarks: Set<TextMark>;
  onToggle: (mark: TextMark) => void;
}

export interface BlockRowProps {
  block: BlockDTO;
  /** 1-based starting number for numbered_list_item rows. */
  listIndex: number;
  /** table_row children of a table block (passed in by the Editor). */
  tableRows: BlockDTO[];
  onChangeText: (id: string, text: string) => void;
  onChangeContent: (id: string, content: Record<string, unknown>) => void;
  onAddBelow: (id: string) => void;
  onDelete: (id: string) => void;
  onConvert: (id: string, conversion: BlockConversion) => void;
  onMove: (id: string, targetId: string, pos: "before" | "after") => void;
  /** On native, report the active selection toolbar to a bottom-docked bar instead of inline above the block. */
  onFormatBarChange?: (blockId: string, bar: BlockFormatBar | null) => void;
  autoFocus?: boolean;
  /** Bump to re-focus an already-mounted block. */
  focusNonce?: number;
}

const DEFAULT_METRICS: RichTextInputMetrics = { fontSize: 19, lineHeight: 28, rowHeight: 38 };

const BLOCK_METRICS: Record<string, RichTextInputMetrics> = {
  paragraph: DEFAULT_METRICS,
  heading1: { fontSize: 34, lineHeight: 42, rowHeight: 50, fontWeight: "600" },
  heading2: { fontSize: 28, lineHeight: 36, rowHeight: 44, fontWeight: "500" },
  heading3: { fontSize: 24, lineHeight: 32, rowHeight: 40, fontWeight: "500" },
  bulleted_list_item: DEFAULT_METRICS,
  numbered_list_item: DEFAULT_METRICS,
  todo: DEFAULT_METRICS,
  quote: { ...DEFAULT_METRICS, fontStyle: "italic" },
  callout: DEFAULT_METRICS,
  code: { fontSize: 17, lineHeight: 24, rowHeight: 38 },
};

const COMPACT_SINGLE_INPUT_STYLE =
  Platform.OS !== "web"
    ? {
        fontSize: 16,
        minHeight: 34,
        paddingVertical: 0,
        textAlignVertical: "center" as const,
        includeFontPadding: false,
      }
    : undefined;

const isMultiItemType = (type: string) =>
  type === "todo" || type === "bulleted_list_item" || type === "numbered_list_item";

type TextInputHandle = ComponentRef<typeof TextInput>;

/** Plain-text auto-growing input for code blocks (no inline formatting). */
function CodeBlockInput({
  inputRef,
  value,
  onChangeText,
  metrics,
  autoFocus,
  onFocus,
  onBlur,
}: {
  inputRef: React.MutableRefObject<TextInputHandle | null>;
  value: string;
  onChangeText: (text: string) => void;
  metrics: RichTextInputMetrics;
  autoFocus?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const minHeight = 120;
  const syncWebHeight = useCallback(() => {
    if (Platform.OS !== "web") return;
    const el = inputRef.current as unknown as HTMLTextAreaElement | null;
    if (!el || !el.style) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(minHeight, el.scrollHeight)}px`;
  }, [inputRef]);

  useLayoutEffect(() => {
    syncWebHeight();
  }, [value, syncWebHeight]);

  return (
    <TextInput
      ref={inputRef}
      value={value}
      onChangeText={onChangeText}
      onLayout={syncWebHeight}
      autoFocus={autoFocus}
      multiline
      submitBehavior="newline"
      scrollEnabled={false}
      numberOfLines={Platform.OS === "web" ? 6 : undefined}
      placeholder="// code"
      placeholderTextColor={colors.placeholder}
      selectionColor={colors.accent}
      cursorColor={colors.accent}
      onFocus={onFocus}
      onBlur={onBlur}
      className="w-full font-mono text-ink"
      style={{
        fontSize: metrics.fontSize,
        lineHeight: metrics.lineHeight,
        minHeight,
        paddingVertical: 5,
        ...(Platform.OS === "web"
          ? ({ overflow: "hidden", resize: "none" } as object)
          : { textAlignVertical: "top" as const, includeFontPadding: false }),
      }}
    />
  );
}

/** Id of the block currently being dragged (one drag at a time, shared across rows). */
let draggingId: string | null = null;
/** Mounted rows by block id, so a native drag can hit-test the drop target. */
const rowRefs = new Map<string, any>();
/** Live drop-indicator setters by block id for native drag feedback. */
const rowDropSetters = new Map<string, (pos: "before" | "after" | null) => void>();
/** Set by the page's ScrollView so a drag can lock scrolling and auto-scroll near edges. */
export const dragScroll = {
  y: 0,
  contentHeight: 0,
  layoutHeight: 0,
  scrollTo: null as ((y: number) => void) | null,
  setScrollEnabled: null as ((enabled: boolean) => void) | null,
  measureViewport: null as ((cb: (top: number, height: number) => void) => void) | null,
};
const AUTO_SCROLL_EDGE = 60;
const AUTO_SCROLL_STEP = 8;

function initialItemsFor(block: BlockDTO): EditableRowItem[] {
  if (block.type === "todo") return getTodoItems(block);
  if (block.type === "bulleted_list_item" || block.type === "numbered_list_item") {
    return getListItems(block);
  }
  return [];
}

export function BlockRow({
  block,
  listIndex,
  tableRows,
  onChangeText,
  onChangeContent,
  onAddBelow,
  onDelete,
  onConvert,
  onMove,
  onFormatBarChange,
  autoFocus,
  focusNonce,
}: BlockRowProps) {
  const c = block.content;
  const isCode = block.type === "code";
  const isTodo = block.type === "todo";
  const isMultiItem = isMultiItemType(block.type);

  const [runs, setRuns] = useState<RichText[]>(() => blockToRuns(block));
  const [codeText, setCodeText] = useState(() => (c.type === "code" ? c.text : ""));
  const [items, setItems] = useState<EditableRowItem[]>(() => initialItemsFor(block));
  const [prevType, setPrevType] = useState(block.type);
  if (prevType !== block.type) {
    setPrevType(block.type);
    setRuns(blockToRuns(block));
    setCodeText(c.type === "code" ? c.text : plainTextOf(blockToRuns(block)));
    setItems(initialItemsFor(block));
  }

  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [justCreatedItemId, setJustCreatedItemId] = useState<string | null>(null);
  const [activeSel, setActiveSel] = useState<{
    target: "main" | string;
    start: number;
    end: number;
  } | null>(null);

  const [lang, setLang] = useState(c.type === "code" ? c.language : "plaintext");
  const [url, setUrl] = useState(c.type === "image" ? c.url : "");
  const [caption, setCaption] = useState(
    c.type === "image" ? richTextToPlainText(c.caption) : "",
  );
  const { width: windowWidth } = useWindowDimensions();
  const [menuVisible, setMenuVisible] = useState(false);
  // On desktop web the row controls reveal on hover or focus; native and mobile web keep them visible.
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(0);
  const showChrome =
    Platform.OS !== "web" || windowWidth < 768 || hover || focus > 0 || menuVisible;
  const chromeStyle = { opacity: showChrome ? 1 : 0 } as const;
  const chromeFocus = {
    onFocus: () => setFocus((n) => n + 1),
    onBlur: () => setFocus((n) => Math.max(0, n - 1)),
  };

  // Clear formatting toolbar once focus completely leaves this block.
  useEffect(() => {
    if (focus === 0) setActiveSel(null);
  }, [focus]);

  // ── refs & focus management ────────────────────────────────────────────────
  const rowRef = useRef<any>(null);
  const richInputRef = useRef<RichTextInputHandle | null>(null);
  const codeInputRef = useRef<TextInputHandle | null>(null);
  const itemInputRefs = useRef<Map<string, RichTextInputHandle | null>>(new Map());
  const pendingFocusItemId = useRef<string | null>(null);

  // Focus newly added or adjacent sub-item after state updates.
  useEffect(() => {
    if (pendingFocusItemId.current) {
      const target = itemInputRefs.current.get(pendingFocusItemId.current);
      if (target) {
        target.focus();
        pendingFocusItemId.current = null;
      }
    }
  }, [items]);

  // Re-focus on demand (autoFocus alone only applies on mount).
  useEffect(() => {
    if (!autoFocus) return;
    if (isMultiItem) {
      const firstId = items[0]?.id;
      if (firstId) itemInputRefs.current.get(firstId)?.focus();
    } else if (isCode) {
      codeInputRef.current?.focus();
    } else {
      richInputRef.current?.focus();
    }
  }, [autoFocus, focusNonce]);

  const handleRef = useRef<any>(null);
  const [dropPos, setDropPos] = useState<"before" | "after" | null>(null);
  const moveRef = useRef(onMove);
  moveRef.current = onMove;

  // Native reorder: drag the grip, drop on the row under the finger.
  const dragY = useRef(new Animated.Value(0)).current;
  const [dragging, setDragging] = useState(false);
  const idRef = useRef(block.id);
  idRef.current = block.id;
  useEffect(() => {
    rowRefs.set(block.id, rowRef);
    rowDropSetters.set(block.id, setDropPos);
    return () => {
      rowRefs.delete(block.id);
      rowDropSetters.delete(block.id);
    };
  }, [block.id]);

  const drag = useRef({
    holding: false,
    active: false,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    tick: undefined as ReturnType<typeof setInterval> | undefined,
    startScroll: 0,
    dy: 0,
    moveY: 0,
    viewportTop: 100,
    viewportBottom: Dimensions.get("window").height - 40,
    snapshots: [] as Array<{ id: string; y: number; h: number }>,
    target: null as { id: string; pos: "before" | "after" } | null,
  }).current;

  const findDropTarget = (fingerY: number): { id: string; pos: "before" | "after" } | null => {
    const snaps = drag.snapshots;
    if (snaps.length === 0) return null;
    const deltaScroll = dragScroll.y - drag.startScroll;
    const first = snaps[0];
    if (fingerY < first.y - deltaScroll) return { id: first.id, pos: "before" };
    const last = snaps[snaps.length - 1];
    if (fingerY >= last.y - deltaScroll + last.h) return { id: last.id, pos: "after" };
    let closest: { id: string; pos: "before" | "after"; dist: number } | null = null;
    for (const snap of snaps) {
      const y = snap.y - deltaScroll;
      const mid = y + snap.h / 2;
      if (fingerY >= y && fingerY < y + snap.h) {
        return { id: snap.id, pos: fingerY < mid ? "before" : "after" };
      }
      const dist = Math.abs(fingerY - mid);
      if (!closest || dist < closest.dist) {
        closest = { id: snap.id, pos: fingerY < mid ? "before" : "after", dist };
      }
    }
    return closest ? { id: closest.id, pos: closest.pos } : null;
  };

  const updateDropTarget = (fingerY: number) => {
    const next = findDropTarget(fingerY);
    const prev = drag.target;
    if (prev?.id === next?.id && prev?.pos === next?.pos) return;
    if (prev) rowDropSetters.get(prev.id)?.(null);
    if (next) rowDropSetters.get(next.id)?.(next.pos);
    drag.target = next;
  };

  const stopDrag = () => {
    const wasHolding = drag.holding;
    drag.holding = false;
    clearTimeout(drag.timer);
    drag.timer = undefined;
    clearInterval(drag.tick);
    drag.tick = undefined;
    if (drag.target) {
      rowDropSetters.get(drag.target.id)?.(null);
      drag.target = null;
    }
    drag.snapshots = [];
    drag.active = false;
    setDragging(false);
    dragY.setValue(0);
    if (wasHolding) dragScroll.setScrollEnabled?.(true);
  };

  useEffect(() => () => stopDrag(), []);

  const activateDrag = () => {
    if (drag.active) return;
    clearTimeout(drag.timer);
    drag.timer = undefined;
    drag.active = true;
    drag.startScroll = dragScroll.y;
    drag.snapshots = [];
    drag.target = null;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setDragging(true);
    dragY.setValue(drag.dy);

    dragScroll.measureViewport?.((top, height) => {
      drag.viewportTop = top;
      drag.viewportBottom = top + height;
    });

    const self = idRef.current;
    const snaps: Array<{ id: string; y: number; h: number }> = [];
    for (const [id, ref] of rowRefs) {
      if (id === self) continue;
      ref.current?.measureInWindow?.((_x: number, y: number, _w: number, h: number) => {
        if (h > 0) {
          snaps.push({ id, y, h });
          snaps.sort((a, b) => a.y - b.y);
          drag.snapshots = snaps;
          if (drag.active) updateDropTarget(drag.moveY);
        }
      });
    }

    // Auto-scroll smoothly only while the finger is near the ScrollView's top/bottom edge.
    drag.tick = setInterval(() => {
      if (!drag.active || !dragScroll.scrollTo) return;
      const maxScroll = Math.max(0, dragScroll.contentHeight - dragScroll.layoutHeight);
      if (maxScroll <= 0) return;
      const topEdge = drag.viewportTop + AUTO_SCROLL_EDGE;
      const bottomEdge = drag.viewportBottom - AUTO_SCROLL_EDGE;
      let step = 0;
      if (drag.moveY < topEdge && dragScroll.y > 0) {
        step = -AUTO_SCROLL_STEP;
      } else if (drag.moveY > bottomEdge && dragScroll.y < maxScroll) {
        step = AUTO_SCROLL_STEP;
      }
      if (step !== 0) {
        const nextY = Math.max(0, Math.min(maxScroll, dragScroll.y + step));
        if (nextY !== dragScroll.y) {
          dragScroll.y = nextY;
          dragScroll.scrollTo(nextY);
          dragY.setValue(drag.dy + dragScroll.y - drag.startScroll);
          updateDropTarget(drag.moveY);
        }
      }
    }, 16);
  };

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (evt) => {
        drag.holding = true;
        dragScroll.setScrollEnabled?.(false);
        const pageY = evt.nativeEvent.pageY;
        const winH = Dimensions.get("window").height;
        drag.dy = 0;
        drag.moveY = pageY;
        drag.viewportTop = 100;
        drag.viewportBottom = winH - 40;
        drag.timer = setTimeout(activateDrag, 150);
      },
      onPanResponderMove: (evt, g) => {
        const pageY = evt.nativeEvent.pageY || g.moveY;
        drag.dy = g.dy;
        drag.moveY = pageY;
        if (!drag.active && Math.abs(g.dy) >= 4) {
          activateDrag();
        }
        if (drag.active) {
          dragY.setValue(g.dy + dragScroll.y - drag.startScroll);
          updateDropTarget(pageY);
        }
      },
      onPanResponderRelease: () => {
        const wasActive = drag.active;
        const target = drag.target ?? (wasActive ? findDropTarget(drag.moveY) : null);
        stopDrag();
        if (wasActive && target) {
          Haptics.selectionAsync().catch(() => {});
          moveRef.current(idRef.current, target.id, target.pos);
        }
      },
      onPanResponderTerminate: stopDrag,
    }),
  ).current;

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const row = rowRef.current as HTMLElement | null;
    const handle = handleRef.current as HTMLElement | null;
    if (!row || !handle) return;
    const posFor = (e: DragEvent) => {
      const r = row.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2 ? "before" : "after";
    };
    const onStart = (e: DragEvent) => {
      draggingId = block.id;
      e.dataTransfer?.setData("text/plain", block.id);
      if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
      e.dataTransfer?.setDragImage(row, 0, 0);
    };
    const onEnd = () => {
      draggingId = null;
      setDropPos(null);
    };
    const onOver = (e: DragEvent) => {
      if (!draggingId || draggingId === block.id) return;
      e.preventDefault();
      setDropPos(posFor(e));
    };
    const onLeave = (e: DragEvent) => {
      if (!row.contains(e.relatedTarget as Node | null)) setDropPos(null);
    };
    const onDrop = (e: DragEvent) => {
      if (!draggingId || draggingId === block.id) return;
      e.preventDefault();
      moveRef.current(draggingId, block.id, posFor(e));
      onEnd();
    };
    handle.draggable = true;
    handle.addEventListener("dragstart", onStart);
    handle.addEventListener("dragend", onEnd);
    row.addEventListener("dragover", onOver);
    row.addEventListener("dragleave", onLeave);
    row.addEventListener("drop", onDrop);
    return () => {
      handle.removeEventListener("dragstart", onStart);
      handle.removeEventListener("dragend", onEnd);
      row.removeEventListener("dragover", onOver);
      row.removeEventListener("dragleave", onLeave);
      row.removeEventListener("drop", onDrop);
    };
  }, [block.id]);

  // Reflect externally supplied image/code fields when block changes.
  useEffect(() => {
    if (block.type === "image" && c.type === "image") {
      setUrl(c.url);
      setCaption(richTextToPlainText(c.caption));
    }
    if (block.type === "code" && c.type === "code") {
      setLang(c.language);
    }
  }, [block.type, c]);

  // ── text & rich-text mutations ──────────────────────────────────────────────
  function handleMainRunsChange(nextRuns: RichText[]) {
    const nextPlain = plainTextOf(nextRuns);
    const prevPlain = plainTextOf(runs);
    if (nextPlain === "/" && prevPlain === "") {
      setMenuVisible(true);
      return;
    }
    setRuns(nextRuns);
    onChangeContent(block.id, richTextToContent(block.type, nextRuns, block));
  }

  function handleCodeChange(value: string) {
    setCodeText(value);
    onChangeText(block.id, value);
  }

  // ── multi-row item mutations (todo, bulleted list, numbered list) ───────────
  function commitItems(next: EditableRowItem[]) {
    setItems(next);
    if (block.type === "todo") {
      onChangeContent(block.id, todoItemsToContent(next, block));
    } else if (block.type === "bulleted_list_item" || block.type === "numbered_list_item") {
      onChangeContent(block.id, listItemsToContent(block.type, next, block));
    }
  }

  function handleItemRunsChange(itemId: string, nextRuns: RichText[], allowNewline = false) {
    const idx = items.findIndex((it) => it.id === itemId);
    if (idx < 0) return;

    const nextPlain = plainTextOf(nextRuns);
    const prevPlain = plainTextOf(items[idx].runs);

    // A lone "/" in the only empty item opens the block menu.
    if (nextPlain === "/" && items.length === 1 && prevPlain === "") {
      setMenuVisible(true);
      return;
    }

    // Pressing Return on iOS/Android (or pasting multi-line text) inserts "\n".
    // Split automatically into separate checklist/list rows inside this block, preserving marks.
    if (!allowNewline && nextPlain.includes("\n")) {
      const lineRuns = splitRunsByNewline(nextRuns);
      // Tapping Return on an empty trailing item exits into a new paragraph below.
      if (
        lineRuns.length === 2 &&
        plainTextOf(lineRuns[0]) === "" &&
        plainTextOf(lineRuns[1]) === "" &&
        items.length > 1 &&
        idx === items.length - 1
      ) {
        commitItems(items.slice(0, -1));
        onAddBelow(block.id);
        return;
      }
      const created: EditableRowItem[] = lineRuns.slice(1).map((r) => ({
        id: makeItemId(),
        runs: r,
        ...(isTodo ? { checked: false } : {}),
      }));
      const next = [
        ...items.slice(0, idx),
        { ...items[idx], runs: lineRuns[0] },
        ...created,
        ...items.slice(idx + 1),
      ];
      const newFocusId = created[created.length - 1].id;
      pendingFocusItemId.current = newFocusId;
      setJustCreatedItemId(newFocusId);
      commitItems(next);
      return;
    }

    commitItems(items.map((it) => (it.id === itemId ? { ...it, runs: nextRuns } : it)));
  }

  function handleItemEnter(itemId: string, cursorPos: number) {
    const idx = items.findIndex((it) => it.id === itemId);
    if (idx < 0) return;
    const current = items[idx];
    const currentPlain = plainTextOf(current.runs);

    // Pressing Enter on an empty last item (when > 1 item) exits into a new block below.
    if (currentPlain === "" && items.length > 1 && idx === items.length - 1) {
      commitItems(items.slice(0, -1));
      onAddBelow(block.id);
      return;
    }

    const [beforeRuns, afterRuns] = splitRunsAt(current.runs, cursorPos);
    const created: EditableRowItem = {
      id: makeItemId(),
      runs: afterRuns,
      ...(isTodo ? { checked: false } : {}),
    };
    const next = [
      ...items.slice(0, idx),
      { ...current, runs: beforeRuns },
      created,
      ...items.slice(idx + 1),
    ];
    pendingFocusItemId.current = created.id;
    setJustCreatedItemId(created.id);
    commitItems(next);
  }

  function handleItemToggle(itemId: string) {
    commitItems(items.map((it) => (it.id === itemId ? { ...it, checked: !it.checked } : it)));
  }

  function handleItemRemove(itemId: string) {
    if (items.length <= 1) return;
    const idx = items.findIndex((it) => it.id === itemId);
    if (idx < 0) return;
    const next = items.filter((it) => it.id !== itemId);
    const focusTarget = next[Math.max(0, idx - 1)];
    if (focusTarget) pendingFocusItemId.current = focusTarget.id;
    commitItems(next);
  }

  // ── selection & inline formatting (Bold, Italic, H1–H5) ────────────────────
  function handleSelection(target: "main" | string, sel: TextSelection) {
    const start = Math.min(sel.start, sel.end);
    const end = Math.max(sel.start, sel.end);
    if (end > start) {
      setActiveSel({ target, start, end });
    } else {
      setActiveSel((prev) => (prev && prev.target === target ? null : prev));
    }
  }

  function handleToggleMark(mark: TextMark) {
    if (!activeSel || activeSel.end <= activeSel.start) return;
    const { target, start, end } = activeSel;
    if (target === "main") {
      richInputRef.current?.setSelection?.(start, end);
      const next = toggleMarkInRange(runs, start, end, mark);
      setRuns(next);
      onChangeContent(block.id, richTextToContent(block.type, next, block));
      return;
    }
    itemInputRefs.current.get(target)?.setSelection?.(start, end);
    const nextItems = items.map((it) =>
      it.id === target
        ? { ...it, runs: toggleMarkInRange(it.runs, start, end, mark) }
        : it,
    );
    commitItems(nextItems);
  }

  const toggleMarkRef = useRef(handleToggleMark);
  toggleMarkRef.current = handleToggleMark;

  const activeTargetRuns =
    activeSel && activeSel.end > activeSel.start
      ? activeSel.target === "main"
        ? runs
        : (items.find((it) => it.id === activeSel.target)?.runs ?? [])
      : [];
  const activeMarks =
    activeSel && activeSel.end > activeSel.start
      ? activeMarksInRange(activeTargetRuns, activeSel.start, activeSel.end)
      : null;
  const activeMarksKey = activeMarks ? [...activeMarks].sort().join(",") : null;
  const useDockedFormatBar = Platform.OS !== "web" && Boolean(onFormatBarChange);

  useEffect(() => {
    if (!useDockedFormatBar || !onFormatBarChange) return;
    if (activeMarksKey !== null && activeMarks) {
      onFormatBarChange(block.id, {
        activeMarks,
        onToggle: (mark) => toggleMarkRef.current(mark),
      });
    } else {
      onFormatBarChange(block.id, null);
    }
  }, [block.id, activeMarksKey, useDockedFormatBar, onFormatBarChange]);

  useEffect(() => {
    if (!useDockedFormatBar || !onFormatBarChange) return;
    return () => onFormatBarChange(block.id, null);
  }, [block.id, useDockedFormatBar, onFormatBarChange]);

  function updateImage(patch: { url?: string; caption?: string }) {
    const nextUrl = patch.url ?? url;
    const nextCaption = patch.caption ?? caption;
    const old = c.type === "image" ? c : undefined;
    onChangeContent(block.id, {
      type: "image",
      url: nextUrl,
      ...(old?.alt !== undefined ? { alt: old.alt } : {}),
      ...(old?.mime_type !== undefined ? { mime_type: old.mime_type } : {}),
      caption: [textRun(nextCaption)],
    });
  }

  function updateLanguage(value: string) {
    setLang(value);
    const old = c.type === "code" ? c : undefined;
    onChangeContent(block.id, {
      type: "code",
      text: codeText,
      language: value,
      ...(old?.caption !== undefined ? { caption: old.caption } : {}),
    });
  }

  // ── text-bearing block input ────────────────────────────────────────────────
  const metrics = BLOCK_METRICS[block.type] ?? DEFAULT_METRICS;
  const richTextInput: ReactNode = (
    <RichTextInput
      ref={richInputRef}
      runs={runs}
      onChangeRuns={handleMainRunsChange}
      metrics={metrics}
      placeholder="Type / for blocks"
      autoFocus={autoFocus && !isMultiItem && !isCode}
      enterMode="newline"
      onCmdEnter={() => onAddBelow(block.id)}
      onSelectionChange={(sel) => handleSelection("main", sel)}
      onToggleMark={handleToggleMark}
      onFocus={() => setFocus((n) => n + 1)}
      onBlur={() => setFocus((n) => Math.max(0, n - 1))}
    />
  );

  let body: ReactNode;

  if (isMultiItem) {
    body = (
      <View className="gap-0.5">
        {items.map((item, idx) => {
          const checked = Boolean(item.checked);
          const itemPlain = plainTextOf(item.runs);
          let itemPrefix: ReactNode = null;
          if (isTodo) {
            itemPrefix = (
              <Pressable
                onPress={() => handleItemToggle(item.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                aria-checked={checked}
                accessibilityLabel={itemPlain || `To-do item ${idx + 1}`}
                hitSlop={10}
                style={{
                  width: 28,
                  height: metrics.rowHeight,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {checked ? (
                  <SquareCheck size={22} strokeWidth={1.5} color={colors.accent} />
                ) : (
                  <Square size={22} strokeWidth={1.5} color={colors.inkLight} />
                )}
              </Pressable>
            );
          } else if (block.type === "bulleted_list_item") {
            itemPrefix = (
              <View
                style={{
                  width: 24,
                  height: metrics.rowHeight,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text className="text-lg text-ink" style={{ includeFontPadding: false }}>
                  •
                </Text>
              </View>
            );
          } else {
            itemPrefix = (
              <View
                style={{
                  minWidth: 26,
                  height: metrics.rowHeight,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text className="text-base text-inkLight" style={{ includeFontPadding: false }}>
                  {listIndex + idx}.
                </Text>
              </View>
            );
          }

          return (
            <View key={item.id} className="flex-row items-start gap-1.5">
              {itemPrefix}
              <View className="min-w-0 flex-1">
                <RichTextInput
                  ref={(el) => {
                    if (el) itemInputRefs.current.set(item.id, el);
                    else itemInputRefs.current.delete(item.id);
                  }}
                  runs={item.runs}
                  onChangeRuns={(nextRuns, allowNl) =>
                    handleItemRunsChange(item.id, nextRuns, allowNl)
                  }
                  metrics={metrics}
                  placeholder={
                    idx === 0
                      ? isTodo
                        ? "To-do item"
                        : "List item"
                      : isTodo
                        ? "Another to-do"
                        : "Another item"
                  }
                  autoFocus={item.id === justCreatedItemId || (autoFocus && idx === 0)}
                  strikethrough={isTodo && checked}
                  enterMode="split"
                  onEnter={(pos) => handleItemEnter(item.id, pos)}
                  onBackspaceEmpty={() => handleItemRemove(item.id)}
                  onSelectionChange={(sel) => handleSelection(item.id, sel)}
                  onToggleMark={handleToggleMark}
                  onFocus={() => {
                    setFocus((n) => n + 1);
                    setFocusedItemId(item.id);
                    if (justCreatedItemId === item.id) setJustCreatedItemId(null);
                  }}
                  onBlur={() => {
                    setFocus((n) => Math.max(0, n - 1));
                    setFocusedItemId((curr) => (curr === item.id ? null : curr));
                  }}
                />
              </View>
              {items.length > 1 && focusedItemId === item.id && itemPlain === "" ? (
                <Pressable
                  onPress={() => handleItemRemove(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel="Remove item"
                  hitSlop={8}
                  style={{
                    width: 28,
                    height: metrics.rowHeight,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Minus size={16} strokeWidth={1.75} color={colors.inkFaint} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
    );
  } else if (isCode) {
    body = (
      <View className="rounded-lg border border-border bg-surface-hover px-3 py-2">
        <CodeBlockInput
          inputRef={codeInputRef}
          value={codeText}
          onChangeText={handleCodeChange}
          metrics={metrics}
          autoFocus={autoFocus}
          onFocus={() => setFocus((n) => n + 1)}
          onBlur={() => setFocus((n) => Math.max(0, n - 1))}
        />
        <View className="mt-2 flex-row items-center gap-2">
          <Text className="text-xs text-inkLight">Language</Text>
          <TextInput
            value={lang}
            onChangeText={updateLanguage}
            placeholder="plaintext"
            placeholderTextColor={colors.inkFaint}
            autoCapitalize="none"
            autoCorrect={false}
            className={`min-w-0 flex-1 rounded border border-border bg-surface px-2 text-ink ${
              Platform.OS === "web" ? "py-1 text-xs" : ""
            }`}
            style={COMPACT_SINGLE_INPUT_STYLE}
          />
        </View>
      </View>
    );
  } else if (block.type === "callout") {
    body = (
      <View className="flex-row items-start gap-2 rounded-lg bg-surface-hover px-3 py-2">
        <View
          style={{
            height: metrics.rowHeight,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {c.type === "callout" && c.icon ? (
            <Text className="text-base" style={{ includeFontPadding: false }}>
              {c.icon}
            </Text>
          ) : (
            <Lightbulb size={20} strokeWidth={1.5} color={colors.inkLight} />
          )}
        </View>
        <View className="min-w-0 flex-1">{richTextInput}</View>
      </View>
    );
  } else if (block.type === "quote") {
    body = (
      <View className="flex-row items-stretch gap-2.5">
        <View className="my-1 w-0.5 bg-inkFaint" />
        <View className="min-w-0 flex-1">{richTextInput}</View>
      </View>
    );
  } else if (block.type === "divider") {
    body = (
      <View style={{ height: metrics.rowHeight, justifyContent: "center" }}>
        <View className="h-px w-full bg-border" />
      </View>
    );
  } else if (block.type === "image") {
    body = (
      <View className="gap-2">
        {url.trim() !== "" ? (
          <Image
            source={{ uri: url }}
            resizeMode="cover"
            style={{ width: "100%", height: 200, borderRadius: 8 }}
          />
        ) : (
          <View className="h-32 items-center justify-center rounded-lg bg-surface-hover">
            <Text className="text-sm text-inkLight">No image URL yet</Text>
          </View>
        )}
        <TextInput
          value={url}
          onChangeText={(value) => {
            setUrl(value);
            updateImage({ url: value });
          }}
          placeholder="Image URL"
          placeholderTextColor={colors.inkFaint}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          className={`rounded border border-border px-2 text-ink ${
            Platform.OS === "web" ? "py-1 text-xs" : ""
          }`}
          style={COMPACT_SINGLE_INPUT_STYLE}
        />
        <TextInput
          value={caption}
          onChangeText={(value) => {
            setCaption(value);
            updateImage({ caption: value });
          }}
          placeholder="Caption"
          placeholderTextColor={colors.inkFaint}
          className={`rounded border border-border px-2 text-ink ${
            Platform.OS === "web" ? "py-1 text-xs" : ""
          }`}
          style={COMPACT_SINGLE_INPUT_STYLE}
        />
      </View>
    );
  } else if (block.type === "database") {
    body = c.type === "database" ? <DatabaseView databaseId={c.database_id} /> : null;
  } else if (block.type === "page_ref") {
    body =
      c.type === "page_ref" ? (
        <PageRefCard pageId={c.page_id} title={c.title} icon={c.icon} />
      ) : null;
  } else if (block.type === "table") {
    const table = c.type === "table" ? c : undefined;
    const rowCellCount = (row: BlockDTO) =>
      row.content.type === "table_row" ? row.content.cells.length : 0;
    const columnCount = Math.max(table?.column_count ?? 1, 1, ...tableRows.map(rowCellCount));
    body = (
      <ScrollView horizontal contentContainerStyle={{ minWidth: "100%" }}>
        <View>
          {tableRows.map((row, rowIndex) => {
            const cells = row.content.type === "table_row" ? row.content.cells : [];
            return (
              <View key={row.id} className="flex-row">
                {Array.from({ length: Math.max(columnCount, cells.length) }, (_, colIndex) => (
                  <View
                    key={colIndex}
                    className="border-b border-r border-border px-2 py-2"
                    style={{ minWidth: 100, flex: 1 }}
                  >
                    <Text
                      className={`text-sm text-ink ${
                        table?.has_header_row && rowIndex === 0 ? "font-medium" : ""
                      }`}
                    >
                      {richTextToPlainText(cells[colIndex])}
                    </Text>
                  </View>
                ))}
              </View>
            );
          })}
          {tableRows.length === 0 ? (
            <Text className="py-2 text-sm text-inkLight">Empty table</Text>
          ) : null}
        </View>
      </ScrollView>
    );
  } else {
    body = richTextInput;
  }

  const summarySource = isMultiItem
    ? plainTextOf(items[0]?.runs ?? [])
    : isCode
      ? codeText
      : plainTextOf(runs);
  const blockSummary = (summarySource ?? "").trim().slice(0, 32);
  const menuLabel = blockSummary
    ? `Block options for ${blockSummary}`
    : `Block options (${block.type.replace(/_/g, " ")})`;

  const CTRL = {
    width: 24,
    height: metrics.rowHeight,
    alignItems: "center",
    justifyContent: "center",
  } as const;

  return (
    <Animated.View
      ref={rowRef}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      className={`rounded-md py-1 ${focus > 0 ? "bg-surface-hover/50" : ""}`}
      style={
        dragging
          ? { transform: [{ translateY: dragY }], opacity: 0.85, zIndex: 50, elevation: 8 }
          : undefined
      }
    >
      {dropPos ? (
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 h-0.5 bg-accent"
          style={dropPos === "before" ? { top: 0 } : { bottom: 0 }}
        />
      ) : null}

      {activeMarks && !useDockedFormatBar ? (
        <View className="ml-6">
          <FormatToolbar activeMarks={activeMarks} onToggle={handleToggleMark} />
        </View>
      ) : null}

      <View className="flex-row items-start gap-1">
        {Platform.OS === "web" ? (
          <View
            ref={handleRef}
            accessibilityLabel="Drag to reorder"
            style={[CTRL, chromeStyle, { cursor: "grab" } as object]}
          >
            <GripVertical size={18} strokeWidth={1.5} color={colors.inkFaint} />
          </View>
        ) : (
          <View
            accessibilityLabel="Drag to reorder"
            hitSlop={{ top: 4, bottom: 4, left: 8, right: 2 }}
            style={CTRL}
            {...pan.panHandlers}
          >
            <GripVertical size={18} strokeWidth={1.5} color={colors.inkFaint} />
          </View>
        )}

        <View className="min-w-0 flex-1">{body}</View>

        <Pressable
          onPress={() => setMenuVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={menuLabel}
          hitSlop={8}
          style={[CTRL, chromeStyle]}
          {...chromeFocus}
        >
          <MoreHorizontal size={20} strokeWidth={1.5} color={colors.inkFaint} />
        </Pressable>
      </View>

      {isCode ? (
        <Pressable
          onPress={() => onAddBelow(block.id)}
          accessibilityRole="button"
          hitSlop={12}
          className="ml-8 mt-1 self-start"
        >
          <Text className="text-xs text-accent">Add block below</Text>
        </Pressable>
      ) : null}

      <SlashMenu
        pageId={block.page_id}
        visible={menuVisible}
        onClose={() => setMenuVisible(false)}
        onSelect={(conversion) => onConvert(block.id, conversion)}
        onAddBelow={() => onAddBelow(block.id)}
        onDelete={() => onDelete(block.id)}
      />
    </Animated.View>
  );
}

/** Convenience for callers that only need to know if a row is text-bearing. */
export function isTextType(type: string): boolean {
  return type in BLOCK_METRICS;
}
