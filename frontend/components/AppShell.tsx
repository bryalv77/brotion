import { ThemedModal } from "@/components/ThemedModal";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, Text, View, useWindowDimensions } from "react-native";
import { usePathname } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Menu } from "lucide-react-native";
import { colors } from "@/lib/theme";
import { useWorkspaces } from "@/hooks/useWorkspaces";
import { Sidebar } from "./Sidebar";
import { QuickSearch } from "./QuickSearch";
import { Toaster } from "./Toaster";

const SIDEBAR_WIDTH = 280;
const DRAWER_BREAKPOINT = 768;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const useDrawer = Platform.OS !== "web" || windowWidth < DRAWER_BREAKPOINT;
  const drawerWidth = Math.max(windowWidth, 1);
  const { data: workspaces } = useWorkspaces();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const drawerProgress = useRef(new Animated.Value(0)).current;

  // Close the mobile drawer automatically when navigating to a new route or widening to desktop.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, useDrawer]);

  useEffect(() => {
    const useNativeDriver = Platform.OS !== "web";
    if (drawerOpen && !drawerMounted) {
      drawerProgress.setValue(0);
      setDrawerMounted(true);
      return;
    }
    if (drawerOpen && drawerMounted) {
      Animated.timing(drawerProgress, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }).start();
    } else if (!drawerOpen && drawerMounted) {
      Animated.timing(drawerProgress, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver,
      }).start(({ finished }) => {
        if (finished) setDrawerMounted(false);
      });
    }
  }, [drawerOpen, drawerMounted, drawerProgress]);

  // Workspace routes carry the id in the URL. Page and index routes don't, so
  // fall back to the first workspace (the one the index route redirects to).
  const workspaceId =
    pathname.match(/\/workspace\/([^/]+)/)?.[1] ?? workspaces?.[0]?.id;

  if (!useDrawer) {
    return (
      <View className="h-screen flex-row bg-surface">
        <View className="h-full shrink-0 border-r border-border" style={{ width: SIDEBAR_WIDTH }}>
          <Sidebar workspaceId={workspaceId} />
        </View>
        <View className="min-w-0 flex-1">{children}</View>
        <Toaster />
        <QuickSearch />
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="h-14 flex-row items-center border-b border-border px-3">
        <Pressable
          onPress={() => setDrawerOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open sidebar"
          hitSlop={10}
          className="h-10 w-10 items-center justify-center rounded-md active:bg-surface-hover"
        >
          <Menu size={22} strokeWidth={1.5} color={colors.ink} />
        </Pressable>
        <Text className="ml-2 text-lg font-medium text-ink">Notuno</Text>
      </View>

      <View className="min-w-0 flex-1">{children}</View>

      <ThemedModal
        visible={drawerMounted}
        transparent
        statusBarTranslucent
        animationType="none"
        presentationStyle="overFullScreen"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View
          className="flex-1"
          style={Platform.OS === "web" ? { width: windowWidth, height: windowHeight } : undefined}
        >
          <Animated.View
            className="h-full w-full flex-1 bg-surface-sidebar"
            style={{
              width: "100%",
              height: Platform.OS === "web" ? windowHeight : "100%",
              transform: [
                {
                  translateX: drawerProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-drawerWidth, 0],
                  }),
                },
              ],
            }}
          >
            <SafeAreaView className="flex-1 bg-surface-sidebar" style={{ flex: 1, width: "100%" }}>
              <Sidebar
                workspaceId={workspaceId}
                fullWidth
                onClose={() => setDrawerOpen(false)}
              />
            </SafeAreaView>
          </Animated.View>
        </View>
      </ThemedModal>

      <Toaster />
      <QuickSearch />
    </SafeAreaView>
  );
}
