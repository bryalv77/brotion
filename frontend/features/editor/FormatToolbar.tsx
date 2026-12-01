import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import type { TextMark } from "@notion-clone/shared";
import { HEADING_MARKS, type HeadingMark } from "./richText";

export interface FormatToolbarProps {
  activeMarks: Set<TextMark>;
  onToggle: (mark: TextMark) => void;
  /** "floating" sits inline above the block (web); "docked" pins full-width above the keyboard (native). */
  variant?: "floating" | "docked";
}

const HEADING_ITEMS: Array<{ mark: HeadingMark; label: string; aria: string }> = HEADING_MARKS.map(
  (mark, idx) => ({
    mark,
    label: `H${idx + 1}`,
    aria: `Heading ${idx + 1}`,
  }),
);

// Prevent mouse clicks on web from blurring contentEditable and collapsing the selection.
const keepSelectionWebProps =
  Platform.OS === "web"
    ? ({ onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() } as object)
    : undefined;

/**
 * Compact inline formatting bar shown when text is selected inside a block.
 * Supports Bold, Italic, and inline Heading levels H1–H5.
 */
export function FormatToolbar({
  activeMarks,
  onToggle,
  variant = "floating",
}: FormatToolbarProps) {
  const boldActive = activeMarks.has("bold");
  const italicActive = activeMarks.has("italic");
  const isDocked = variant === "docked";

  return (
    <View
      className={
        isDocked
          ? "w-full border-t border-border bg-surface px-2 py-1.5"
          : "mb-1.5 self-start rounded-lg border border-border bg-surface px-1 py-1"
      }
      style={
        isDocked
          ? {
              shadowColor: "#37352f",
              shadowOpacity: 0.08,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: -2 },
              elevation: 6,
            }
          : {
              maxWidth: "100%",
              shadowColor: "#37352f",
              shadowOpacity: 0.08,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            }
      }
      {...keepSelectionWebProps}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        style={{ flexGrow: 0 }}
        contentContainerClassName={
          isDocked ? "flex-row items-center gap-1" : "flex-row items-center gap-0.5"
        }
      >
        <ToolbarButton
          label="B"
          ariaLabel="Bold"
          active={boldActive}
          docked={isDocked}
          textStyle={{ fontWeight: "700" }}
          onPress={() => onToggle("bold")}
        />
        <ToolbarButton
          label="I"
          ariaLabel="Italic"
          active={italicActive}
          docked={isDocked}
          textStyle={{ fontStyle: "italic", fontWeight: "500" }}
          onPress={() => onToggle("italic")}
        />

        <View className="mx-1 h-5 w-px bg-border" />

        {HEADING_ITEMS.map((item) => (
          <ToolbarButton
            key={item.mark}
            label={item.label}
            ariaLabel={item.aria}
            active={activeMarks.has(item.mark)}
            docked={isDocked}
            textStyle={{ fontWeight: "600" }}
            onPress={() => onToggle(item.mark)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function ToolbarButton({
  label,
  ariaLabel,
  active,
  docked,
  textStyle,
  onPress,
}: {
  label: string;
  ariaLabel: string;
  active: boolean;
  docked: boolean;
  textStyle?: { fontWeight?: "500" | "600" | "700"; fontStyle?: "italic" };
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={ariaLabel}
      accessibilityState={{ selected: active }}
      hitSlop={4}
      className={`${
        docked ? "h-10 min-w-[40px] px-2.5" : "h-9 min-w-[34px] px-2"
      } items-center justify-center rounded-md ${
        active ? "bg-accent" : "active:bg-surface-hover"
      }`}
      {...keepSelectionWebProps}
    >
      <Text
        className={`text-sm ${active ? "text-white" : "text-ink"}`}
        style={[textStyle, { includeFontPadding: false }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
