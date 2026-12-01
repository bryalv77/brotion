import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { Text, View } from "react-native";
import type { RichText } from "@notion-clone/shared";
import { colors } from "@/lib/theme";
import {
  HEADING_MARKS,
  HEADING_STYLES,
  applyTextDiff,
  plainTextOf,
  replaceRangeWithText,
  runText,
} from "./richText";
import type {
  RichTextInputHandle,
  RichTextInputMetrics,
  RichTextInputProps,
  TextSelection,
} from "./RichTextInput.types";

function applySpanStyle(
  span: HTMLSpanElement,
  run: RichText,
  metrics: RichTextInputMetrics,
  strikethrough: boolean,
) {
  let fontSize = metrics.fontSize;
  let lineHeight = metrics.lineHeight;
  let fontWeight = metrics.fontWeight ?? "400";
  let fontStyle = metrics.fontStyle ?? "normal";
  let textDecoration = strikethrough ? "line-through" : "none";

  if (run.kind === "text" && run.marks && run.marks.length > 0) {
    for (const h of HEADING_MARKS) {
      if (run.marks.includes(h)) {
        const hs = HEADING_STYLES[h];
        fontSize = hs.fontSize;
        lineHeight = hs.lineHeight;
        fontWeight = hs.fontWeight;
        break;
      }
    }
    if (run.marks.includes("bold")) fontWeight = "700";
    if (run.marks.includes("italic")) fontStyle = "italic";
    if (run.marks.includes("strike")) textDecoration = "line-through";
    if (run.marks.includes("underline") && !strikethrough) textDecoration = "underline";
    if (run.marks.includes("code")) {
      span.style.fontFamily =
        'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';
      span.style.backgroundColor = colors.hover;
      span.style.borderRadius = "4px";
      span.style.padding = "0 3px";
    }
  }

  span.style.fontSize = `${fontSize}px`;
  span.style.lineHeight = `${lineHeight}px`;
  span.style.fontWeight = fontWeight;
  span.style.fontStyle = fontStyle;
  span.style.textDecoration = textDecoration;
}

/** Build clean <span> + <br> DOM children inside a contentEditable root from RichText[]. */
function syncDomFromRuns(
  el: HTMLDivElement,
  runs: readonly RichText[],
  metrics: RichTextInputMetrics,
  strikethrough: boolean,
) {
  const frag = document.createDocumentFragment();
  const plain = plainTextOf(runs);

  if (plain.length > 0) {
    for (const run of runs) {
      const text = runText(run);
      if (!text) continue;
      const lines = text.split("\n");
      lines.forEach((segment, idx) => {
        if (idx > 0) {
          frag.appendChild(document.createElement("br"));
        }
        if (segment.length > 0) {
          const span = document.createElement("span");
          applySpanStyle(span, run, metrics, strikethrough);
          span.textContent = segment;
          frag.appendChild(span);
        }
      });
    }
    // Trailing newline needs a sentinel <br> so the browser renders and focuses the empty last line.
    if (plain.endsWith("\n")) {
      const sentinel = document.createElement("br");
      sentinel.setAttribute("data-sentinel", "1");
      frag.appendChild(sentinel);
    }
  }

  el.innerHTML = "";
  el.appendChild(frag);
}

/** Extract plain text from a contentEditable root, ignoring sentinel trailing <br>. */
function readDomPlainText(root: Node): string {
  let out = "";
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.nodeValue ?? "";
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.tagName === "BR") {
      if (el.getAttribute("data-sentinel") !== "1") out += "\n";
      return;
    }
    const isBlock = el !== root && (el.tagName === "DIV" || el.tagName === "P");
    if (isBlock && out.length > 0 && !out.endsWith("\n")) {
      out += "\n";
    }
    for (let child = el.firstChild; child; child = child.nextSibling) {
      walk(child);
    }
  };
  walk(root);
  return out;
}

/** Compute plain-text character offset for a DOM (container, offset) position inside root. */
function domPointToOffset(root: Node, targetNode: Node, targetOffset: number): number {
  let count = 0;
  let found = false;

  const walk = (node: Node) => {
    if (found) return;
    if (node === targetNode) {
      if (node.nodeType === Node.TEXT_NODE) {
        count += targetOffset;
        found = true;
        return;
      }
      const children = node.childNodes;
      for (let i = 0; i < targetOffset && i < children.length; i++) {
        walk(children[i]);
        if (found) return;
      }
      found = true;
      return;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      count += (node.nodeValue ?? "").length;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    if (el.tagName === "BR") {
      if (el.getAttribute("data-sentinel") !== "1") count += 1;
      return;
    }
    const isBlock = el !== root && (el.tagName === "DIV" || el.tagName === "P");
    if (isBlock && count > 0) count += 1;
    for (let child = el.firstChild; child; child = child.nextSibling) {
      walk(child);
      if (found) return;
    }
  };

  walk(root);
  return count;
}

function getSelectionOffsets(root: HTMLDivElement): TextSelection | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) {
    return null;
  }
  const a = domPointToOffset(root, range.startContainer, range.startOffset);
  const b = domPointToOffset(root, range.endContainer, range.endOffset);
  return { start: Math.min(a, b), end: Math.max(a, b) };
}

/** Map a plain-text character offset back to a DOM (node, offset) inside root. */
function offsetToDomPoint(root: HTMLDivElement, offset: number): { node: Node; offset: number } {
  let remaining = offset;

  const findIn = (node: Node): { node: Node; offset: number } | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      const len = (node.nodeValue ?? "").length;
      if (remaining <= len) return { node, offset: remaining };
      remaining -= len;
      return null;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as HTMLElement;
    if (el.tagName === "BR") {
      if (el.getAttribute("data-sentinel") === "1") return null;
      const parent = el.parentNode ?? root;
      const idx = Array.prototype.indexOf.call(parent.childNodes, el);
      if (remaining === 0) return { node: parent, offset: idx };
      remaining -= 1;
      if (remaining === 0) return { node: parent, offset: idx + 1 };
      return null;
    }
    for (let i = 0; i < el.childNodes.length; i++) {
      const hit = findIn(el.childNodes[i]);
      if (hit) return hit;
    }
    return null;
  };

  const hit = findIn(root);
  if (hit) return hit;
  return { node: root, offset: root.childNodes.length };
}

function restoreSelectionOffsets(root: HTMLDivElement, start: number, end: number) {
  const sel = window.getSelection();
  if (!sel) return;
  const p1 = offsetToDomPoint(root, start);
  const p2 = offsetToDomPoint(root, end);
  const range = document.createRange();
  try {
    range.setStart(p1.node, p1.offset);
    range.setEnd(p2.node, p2.offset);
    sel.removeAllRanges();
    sel.addRange(range);
  } catch {
    // Ignore stale DOM range if element unmounted during transition.
  }
}

/**
 * Web rich-text input backed by an uncontrolled `contentEditable` div with
 * imperatively synced `<span>` runs — supports inline bold, italic, and H1–H5
 * heading spans, native text selection, infinite height growth, and zero React
 * DOM reconciliation conflicts.
 */
export const RichTextInput = forwardRef<RichTextInputHandle, RichTextInputProps>(
  function RichTextInput(
    {
      runs,
      onChangeRuns,
      metrics,
      placeholder,
      autoFocus,
      strikethrough = false,
      enterMode,
      onEnter,
      onCmdEnter,
      onBackspaceEmpty,
      onSelectionChange,
      onToggleMark,
      onFocus,
      onBlur,
      accessibilityLabel,
    },
    forwardedRef,
  ) {
    const divRef = useRef<HTMLDivElement | null>(null);
    const runsRef = useRef(runs);
    runsRef.current = runs;
    // Reference identity of the last runs array already reflected in the DOM.
    const lastDomRunsRef = useRef<readonly RichText[] | null>(null);
    const lastStyleKeyRef = useRef<string>("");
    const pendingSelRef = useRef<TextSelection | null>(null);
    const latestSelRef = useRef<TextSelection>({ start: 0, end: 0 });
    const onSelRef = useRef(onSelectionChange);
    onSelRef.current = onSelectionChange;

    useImperativeHandle(
      forwardedRef,
      () => ({
        focus: () => {
          const el = divRef.current;
          if (!el) return;
          el.focus();
          const len = plainTextOf(runsRef.current).length;
          restoreSelectionOffsets(el, len, len);
        },
      }),
      [],
    );

    const styleKey = `${metrics.fontSize}|${metrics.lineHeight}|${metrics.fontWeight ?? ""}|${metrics.fontStyle ?? ""}|${strikethrough}`;

    useLayoutEffect(() => {
      const el = divRef.current;
      if (!el) return;
      if (lastDomRunsRef.current === runs && lastStyleKeyRef.current === styleKey) {
        return;
      }
      const isFocused = document.activeElement === el;
      const saved =
        pendingSelRef.current ??
        (isFocused ? getSelectionOffsets(el) ?? latestSelRef.current : null);
      pendingSelRef.current = null;

      syncDomFromRuns(el, runs, metrics, strikethrough);
      lastDomRunsRef.current = runs;
      lastStyleKeyRef.current = styleKey;

      if (isFocused && saved) {
        const len = plainTextOf(runs).length;
        const s = Math.max(0, Math.min(saved.start, len));
        const e = Math.max(s, Math.min(saved.end, len));
        restoreSelectionOffsets(el, s, e);
        latestSelRef.current = { start: s, end: e };
        onSelRef.current?.({ start: s, end: e });
      }
    });

    useEffect(() => {
      if (autoFocus && divRef.current) {
        divRef.current.focus();
        const len = plainTextOf(runsRef.current).length;
        restoreSelectionOffsets(divRef.current, len, len);
      }
    }, [autoFocus]);

    // Track browser selection changes whenever this editor has focus.
    useEffect(() => {
      const onDocSelectionChange = () => {
        const el = divRef.current;
        if (!el || document.activeElement !== el) return;
        const sel = getSelectionOffsets(el);
        if (sel) {
          latestSelRef.current = sel;
          onSelRef.current?.(sel);
        }
      };
      document.addEventListener("selectionchange", onDocSelectionChange);
      return () => document.removeEventListener("selectionchange", onDocSelectionChange);
    }, []);

    function handleInput() {
      const el = divRef.current;
      if (!el) return;
      const plain = readDomPlainText(el);
      const sel = getSelectionOffsets(el);
      if (sel) {
        latestSelRef.current = sel;
        onSelRef.current?.(sel);
      }
      const nextRuns = applyTextDiff(runsRef.current, plain);
      runsRef.current = nextRuns;
      lastDomRunsRef.current = nextRuns;
      onChangeRuns(nextRuns, false);
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
      const el = divRef.current;
      if (!el) return;
      const mod = e.metaKey || e.ctrlKey;

      if (mod && e.key.toLowerCase() === "b") {
        e.preventDefault();
        onToggleMark?.("bold");
        return;
      }
      if (mod && e.key.toLowerCase() === "i") {
        e.preventDefault();
        onToggleMark?.("italic");
        return;
      }

      if (e.key === "Backspace" && plainTextOf(runsRef.current) === "" && onBackspaceEmpty) {
        e.preventDefault();
        onBackspaceEmpty();
        return;
      }

      if (e.key === "Enter") {
        e.preventDefault();
        const sel = getSelectionOffsets(el) ?? latestSelRef.current;
        if (enterMode === "newline") {
          if (mod && onCmdEnter) {
            onCmdEnter();
            return;
          }
          const nextRuns = replaceRangeWithText(runsRef.current, sel.start, sel.end, "\n");
          pendingSelRef.current = { start: sel.start + 1, end: sel.start + 1 };
          runsRef.current = nextRuns;
          onChangeRuns(nextRuns, true);
          return;
        }
        // enterMode === "split"
        if (e.shiftKey) {
          const nextRuns = replaceRangeWithText(runsRef.current, sel.start, sel.end, "\n");
          pendingSelRef.current = { start: sel.start + 1, end: sel.start + 1 };
          runsRef.current = nextRuns;
          onChangeRuns(nextRuns, true);
          return;
        }
        onEnter?.(sel.start);
      }
    }

    function handlePaste(e: React.ClipboardEvent<HTMLDivElement>) {
      e.preventDefault();
      const el = divRef.current;
      if (!el) return;
      const pasted = e.clipboardData.getData("text/plain");
      if (!pasted) return;
      const sel = getSelectionOffsets(el) ?? latestSelRef.current;
      const nextRuns = replaceRangeWithText(runsRef.current, sel.start, sel.end, pasted);
      pendingSelRef.current = {
        start: sel.start + pasted.length,
        end: sel.start + pasted.length,
      };
      runsRef.current = nextRuns;
      onChangeRuns(nextRuns, false);
    }

    const isEmpty = plainTextOf(runs).length === 0;

    return (
      <View className="relative w-full">
        {isEmpty ? (
          <View
            pointerEvents="none"
            className="absolute inset-x-0 top-0"
            style={{ paddingVertical: 5 }}
          >
            <Text
              style={{
                fontSize: metrics.fontSize,
                lineHeight: metrics.lineHeight,
                fontWeight: metrics.fontWeight,
                fontStyle: metrics.fontStyle,
                color: colors.placeholder,
              }}
            >
              {placeholder}
            </Text>
          </View>
        ) : null}
        <div
          ref={divRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={accessibilityLabel || placeholder}
          data-placeholder={placeholder}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onFocus={() => {
            onFocus?.();
            const el = divRef.current;
            if (el) {
              const sel = getSelectionOffsets(el);
              if (sel) {
                latestSelRef.current = sel;
                onSelRef.current?.(sel);
              }
            }
          }}
          onBlur={() => {
            onBlur?.();
          }}
          style={{
            width: "100%",
            minHeight: metrics.rowHeight,
            paddingTop: 5,
            paddingBottom: 5,
            fontSize: metrics.fontSize,
            lineHeight: `${metrics.lineHeight}px`,
            fontWeight: metrics.fontWeight ?? "400",
            fontStyle: metrics.fontStyle ?? "normal",
            color: strikethrough ? colors.inkLight : colors.ink,
            outline: "none",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            overflowWrap: "anywhere",
          }}
        />
      </View>
    );
  },
);
