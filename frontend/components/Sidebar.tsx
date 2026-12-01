import { Pressable, ScrollView, Text, View } from "react-native";
import { Link } from "expo-router";
import { Moon, Search, Sun, Trash2, X } from "lucide-react-native";
import { colors } from "@/lib/theme";
import { useIsDark, useTheme } from "@/stores/theme";
import { useUI } from "@/stores/ui";
import { Keycap, Muted } from "@/components/ui";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { FeaturedPages } from "./FeaturedPages";
import { PageTree } from "./PageTree";

/** Persistent on desktop web; rendered inside the full-width drawer by AppShell on mobile. */
export function Sidebar({
  workspaceId,
  fullWidth = false,
  onClose,
}: {
  workspaceId?: string;
  fullWidth?: boolean;
  onClose?: () => void;
}) {
  const setQuickSearchOpen = useUI((s) => s.setQuickSearchOpen);
  const isDark = useIsDark();
  const setMode = useTheme((s) => s.setMode);

  return (
    <View
      className={`flex-1 bg-surface-sidebar ${
        fullWidth ? "w-full" : "h-full w-[280px] border-r border-border"
      }`}
    >
      <View className="flex-row items-center gap-1 border-b border-border p-2">
        <View className="min-w-0 flex-1">
          <WorkspaceSwitcher workspaceId={workspaceId} />
        </View>
        {onClose ? (
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close sidebar"
            hitSlop={8}
            className="h-10 w-10 items-center justify-center rounded-md active:bg-surface-hover"
          >
            <X size={20} strokeWidth={1.5} color={colors.inkLight} />
          </Pressable>
        ) : null}
      </View>

      <View className="p-2">
        <Pressable
          onPress={() => {
            onClose?.();
            setQuickSearchOpen(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Search pages"
          hitSlop={4}
          className="flex-row items-center gap-2 rounded-md px-2 py-2 active:bg-surface-hover"
        >
          <Search size={18} strokeWidth={1.5} color={colors.inkLight} />
          <Text className="flex-1 text-base text-inkLight">Search</Text>
          {!fullWidth ? <Keycap>⌘K</Keycap> : null}
        </Pressable>
      </View>

      <ScrollView className="flex-1 px-2" contentContainerClassName="pb-4">
        <FeaturedPages onNavigate={onClose} />
        {workspaceId ? (
          <PageTree workspaceId={workspaceId} onNavigate={onClose} />
        ) : (
          <Muted className="px-2 py-1">No workspace selected</Muted>
        )}
      </ScrollView>

      <View className="flex-row items-center gap-1 border-t border-border px-2 py-2">
        <Pressable
          onPress={() => setMode(isDark ? "light" : "dark")}
          accessibilityRole="button"
          accessibilityLabel={isDark ? "Switch to light mode" : "Switch to dark mode"}
          hitSlop={4}
          className="h-10 w-10 items-center justify-center rounded-md active:bg-surface-hover"
        >
          {isDark ? <Sun size={18} strokeWidth={1.5} color={colors.inkLight} /> : <Moon size={18} strokeWidth={1.5} color={colors.inkLight} />}
        </Pressable>
        {workspaceId ? (
          <Link href={`/(app)/workspace/${workspaceId}/trash`} asChild>
            <Pressable
              onPress={() => onClose?.()}
              accessibilityRole="link"
              accessibilityLabel="Trash"
              hitSlop={4}
              className="h-10 w-10 items-center justify-center rounded-md active:bg-surface-hover"
            >
              <Trash2 size={18} strokeWidth={1.5} color={colors.inkLight} />
            </Pressable>
          </Link>
        ) : null}
      </View>
    </View>
  );
}
