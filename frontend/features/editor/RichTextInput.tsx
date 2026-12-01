import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentRef,
} from "react";
import {
  Platform,
  Text,
  TextInput,
  type TextInputKeyPressEvent,
  type TextStyle,
} from "react-native";
import type { RichText } from "@notion-clone/shared";
import { colors } from "@/lib/theme";
import {
  HEADING_MARKS,
  HEADING_STYLES,
  applyTextDiff,
  plainTextOf,
  runText,
} from "./richText";
import type {
  RichTextInputHandle,
  RichTextInputMetrics,
  RichTextInputProps,
} from "./RichTextInput.types";

type NativeTextInput = ComponentRef<typeof TextInput>;

function styleForRun(
  run: RichText,
  metrics: RichTextInputMetrics,
  strikethrough: boolean,
): TextStyle {
  let fontSize = metrics.fontSize;
  let lineHeight = metrics.lineHeight;
  let fontWeight = metrics.fontWeight;
  let fontStyle = metrics.fontStyle;
  let textDecorationLine: TextStyle["textDecorationLine"] = strikethrough ? "line-through" : "none";
  let fontFamily: string | undefined;
  let backgroundColor: string | undefined;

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
    if (run.marks.includes("strike")) textDecorationLine = "line-through";
    if (run.marks.includes("underline") && !strikethrough) textDecorationLine = "underline";
    if (run.marks.includes("code")) {
      fontFamily = Platform.OS === "ios" ? "Menlo" : "monospace";
      backgroundColor = colors.hover;
    }
  }
  return {
    fontSize,
    lineHeight,
    fontWeight,
    fontStyle,
    color: strikethrough ? colors.inkLight : colors.ink,
    textDecorationLine,
    ...(fontFamily ? { fontFamily } : {}),
    ...(backgroundColor ? { backgroundColor } : {}),
  };
}

/**
 * Native (iOS / Android) rich-text input backed by React Native's styled
 * `<TextInput><Text>...</Text></TextInput>`, supporting bold, italic, and
 * inline heading levels H1–H5 while growing infinitely with line breaks.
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
      onBackspaceEmpty,
      onSelectionChange,
      onFocus,
      onBlur,
      accessibilityLabel,
    },
    forwardedRef,
  ) {
    const innerRef = useRef<NativeTextInput | null>(null);
    const runsRef = useRef(runs);
    runsRef.current = runs;
    const selectionRef = useRef({ start: 0, end: 0 });
    // When inline marks are toggled, Android EditText briefly collapses selection while
    // updating its <Text> children. Keep the intended range and re-apply it after commit.
    const pendingSelectionRef = useRef<{ start: number; end: number; until: number } | null>(null);
    const restoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      return () => {
        if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
      };
    }, []);

    useEffect(() => {
      const pending = pendingSelectionRef.current;
      if (!pending) return;
      const len = plainTextOf(runs).length;
      const start = Math.max(0, Math.min(pending.start, len));
      const end = Math.max(start, Math.min(pending.end, len));
      if (end <= start) {
        pendingSelectionRef.current = null;
        return;
      }
      const apply = () => {
        innerRef.current?.setSelection?.(start, end);
      };
      apply();
      // Android Fabric can commit nested <Text> spans one frame after React's effect.
      const raf = requestAnimationFrame(apply);
      return () => cancelAnimationFrame(raf);
    }, [runs]);

    useImperativeHandle(
      forwardedRef,
      () => ({
        focus: () => innerRef.current?.focus(),
        setSelection: (start: number, end: number) => {
          const s = Math.min(start, end);
          const e = Math.max(start, end);
          if (e <= s) return;
          pendingSelectionRef.current = { start: s, end: e, until: Date.now() + 250 };
          selectionRef.current = { start: s, end: e };
          if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current);
          restoreTimerRef.current = setTimeout(() => {
            pendingSelectionRef.current = null;
          }, 260);
          innerRef.current?.setSelection?.(s, e);
        },
      }),
      [],
    );

    const plain = plainTextOf(runs);

    function handleChangeText(nextPlain: string) {
      pendingSelectionRef.current = null;
      const nextRuns = applyTextDiff(runsRef.current, nextPlain);
      runsRef.current = nextRuns;
      onChangeRuns(nextRuns, false);
    }

    function handleKeyPress(e: TextInputKeyPressEvent) {
      if (e.nativeEvent.key === "Backspace" && plain === "" && onBackspaceEmpty) {
        onBackspaceEmpty();
      }
    }

    return (
      <TextInput
        ref={innerRef}
        multiline
        submitBehavior="newline"
        scrollEnabled={false}
        onChangeText={handleChangeText}
        onSelectionChange={(e) => {
          const raw = e.nativeEvent.selection;
          const sel = {
            start: Math.min(raw.start, raw.end),
            end: Math.max(raw.start, raw.end),
          };
          const pending = pendingSelectionRef.current;
          if (pending && Date.now() < pending.until) {
            if (sel.start === pending.start && sel.end === pending.end) {
              pendingSelectionRef.current = null;
            } else if (sel.start === sel.end) {
              // Ignore transient collapse fired while EditText replaces its styled spans.
              return;
            } else {
              // User adjusted selection handles to a new range.
              pendingSelectionRef.current = null;
            }
          }
          selectionRef.current = sel;
          onSelectionChange?.(sel);
        }}
        onKeyPress={handleKeyPress}
        onSubmitEditing={
          enterMode === "split" && onEnter ? () => onEnter(selectionRef.current.start) : undefined
        }
        autoFocus={autoFocus}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        selectionColor={Platform.OS === "android" ? `${colors.accent}40` : colors.accent}
        selectionHandleColor={colors.accent}
        cursorColor={colors.accent}
        onFocus={onFocus}
        onBlur={() => {
          pendingSelectionRef.current = null;
          onBlur?.();
        }}
        accessibilityLabel={accessibilityLabel}
        style={{
          width: "100%",
          fontSize: metrics.fontSize,
          lineHeight: metrics.lineHeight,
          fontWeight: metrics.fontWeight,
          fontStyle: metrics.fontStyle,
          minHeight: metrics.rowHeight,
          paddingVertical: 5,
          color: strikethrough ? colors.inkLight : colors.ink,
          textAlignVertical: "top",
          includeFontPadding: false,
        }}
      >
        {plain.length > 0
          ? runs.map((run, idx) => (
              <Text key={idx} style={styleForRun(run, metrics, strikethrough)}>
                {runText(run)}
              </Text>
            ))
          : null}
      </TextInput>
    );
  },
);
