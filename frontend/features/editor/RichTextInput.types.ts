import type { RichText, TextMark } from "@notion-clone/shared";

export interface TextSelection {
  start: number;
  end: number;
}

export interface RichTextInputMetrics {
  fontSize: number;
  lineHeight: number;
  rowHeight: number;
  fontWeight?: "400" | "500" | "600" | "700";
  fontStyle?: "italic";
}

export interface RichTextInputHandle {
  focus: () => void;
  /** Restore a text selection range (e.g. after toggling an inline mark). */
  setSelection?: (start: number, end: number) => void;
}

export interface RichTextInputProps {
  runs: RichText[];
  onChangeRuns: (runs: RichText[], allowNewline?: boolean) => void;
  metrics: RichTextInputMetrics;
  placeholder: string;
  autoFocus?: boolean;
  strikethrough?: boolean;
  enterMode: "newline" | "split";
  onEnter?: (cursorPos: number) => void;
  onCmdEnter?: () => void;
  onBackspaceEmpty?: () => void;
  onSelectionChange?: (selection: TextSelection) => void;
  onToggleMark?: (mark: TextMark) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  accessibilityLabel?: string;
}
