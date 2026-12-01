import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPage, updatePage } from "@/lib/data/pages";
import { qk } from "@/lib/queryClient";
import { usePageBreadcrumbs } from "@/hooks/usePageBreadcrumbs";
import { dragScroll, type BlockFormatBar } from "@/features/editor/BlockRow";
import { Editor, type EditorHandle } from "@/features/editor/Editor";
import { FormatToolbar } from "@/features/editor/FormatToolbar";
import { PageDatabases } from "@/components/PageDatabases";
import { PageMenu } from "@/components/PageMenu";
import { PageAttachments } from "@/components/PageAttachments";
import { PageIcon } from "@/components/PageIcon";
import { IconPicker } from "@/components/IconPicker";
import { H1, Input, Loading, Muted, ErrorBanner } from "@/components/ui";
import { SmilePlus } from "lucide-react-native";
import { colors } from "@/lib/theme";

export default function PageScreen() {
  const { pageId } = useLocalSearchParams<{ pageId: string }>();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [pickingIcon, setPickingIcon] = useState(false);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [formatBar, setFormatBar] = useState<(BlockFormatBar & { blockId: string }) | null>(null);
  const [androidKeyboardLift, setAndroidKeyboardLift] = useState(0);
  const editorRef = useRef<EditorHandle>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const viewportRef = useRef<ComponentRef<typeof View>>(null);
  const scrollMetrics = useRef({ y: 0, contentHeight: 0, layoutHeight: 0 });
  const insets = useSafeAreaInsets();

  const handleFormatBarChange = useCallback(
    (blockId: string, bar: BlockFormatBar | null) => {
      setFormatBar((prev) => {
        if (bar) return { blockId, ...bar };
        return prev?.blockId === blockId ? null : prev;
      });
    },
    [],
  );

  useEffect(() => {
    setFormatBar(null);
  }, [pageId]);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
      const keyboardTop = e.endCoordinates.screenY;
      rootRef.current?.measureInWindow((_x, y, _w, h) => {
        if (h > 0) {
          setAndroidKeyboardLift(Math.max(0, Math.round(y + h - keyboardTop)));
        } else {
          setAndroidKeyboardLift(Math.max(0, Math.round(e.endCoordinates.height - insets.bottom)));
        }
      });
    });
    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      setAndroidKeyboardLift(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [insets.bottom]);

  useFocusEffect(
    useCallback(() => {
      const scrollTo = (y: number) => scrollRef.current?.scrollTo({ y, animated: false });
      const measureViewport = (cb: (top: number, height: number) => void) => {
        viewportRef.current?.measureInWindow((_x, y, _w, h) => {
          if (h > 0) cb(y, h);
        });
      };
      dragScroll.y = scrollMetrics.current.y;
      dragScroll.contentHeight = scrollMetrics.current.contentHeight;
      dragScroll.layoutHeight = scrollMetrics.current.layoutHeight;
      dragScroll.scrollTo = scrollTo;
      dragScroll.setScrollEnabled = setScrollEnabled;
      dragScroll.measureViewport = measureViewport;
      return () => {
        if (dragScroll.scrollTo === scrollTo) dragScroll.scrollTo = null;
        if (dragScroll.setScrollEnabled === setScrollEnabled) dragScroll.setScrollEnabled = null;
        if (dragScroll.measureViewport === measureViewport) dragScroll.measureViewport = null;
        setScrollEnabled(true);
      };
    }, []),
  );

  const { data, isLoading, error } = useQuery({
    queryKey: qk.page(pageId),
    queryFn: () => getPage(pageId!),
    enabled: !!pageId,
  });
  const { data: breadcrumbs } = usePageBreadcrumbs(pageId);

  const rename = useMutation({
    mutationFn: (next: string) => updatePage(pageId!, { title: next }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.page(pageId) });
      void qc.invalidateQueries({ queryKey: qk.childPages }); // sidebar tree + featured
      void qc.invalidateQueries({ queryKey: ["breadcrumbs"] });
    },
  });

  const setIcon = useMutation({
    mutationFn: (icon: string | null) => updatePage(pageId!, { icon }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.page(pageId) });
      void qc.invalidateQueries({ queryKey: qk.childPages });
      void qc.invalidateQueries({ queryKey: ["breadcrumbs"] });
    },
  });

  useEffect(() => {
    if (data?.page.title !== undefined) setTitle(data.page.title);
  }, [data?.page.title]);

  if (isLoading) return <Loading label="Loading page…" />;
  if (error || !data) {
    return (
      <View className="flex-1 items-center justify-center p-8">
        <Muted>Page not found</Muted>
      </View>
    );
  }

  const { page, blocks } = data;
  const isUntitled = !page.title || page.title.trim().toLowerCase() === "untitled";

  const startEditingTitle = () => {
    setTitle(isUntitled ? "" : page.title);
    setEditingTitle(true);
  };

  const commitTitle = (focusBody = false) => {
    setEditingTitle(false);
    const next = title.trim() || "Untitled";
    setTitle(next);
    if (next !== page.title) rename.mutate(next);
    if (focusBody) editorRef.current?.focusFirstOrAppend();
  };

  return (
    <View ref={rootRef} className="flex-1 bg-surface">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? insets.top + 56 : 0}
        style={
          Platform.OS === "android" && androidKeyboardLift > 0
            ? { paddingBottom: androidKeyboardLift }
            : undefined
        }
      >
        <View ref={viewportRef} className="flex-1">
      <ScrollView
        ref={scrollRef}
        scrollEnabled={scrollEnabled}
        keyboardShouldPersistTaps="handled"
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          scrollMetrics.current.y = y;
          dragScroll.y = y;
        }}
        onContentSizeChange={(_w, h) => {
          scrollMetrics.current.contentHeight = h;
          dragScroll.contentHeight = h;
        }}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          scrollMetrics.current.layoutHeight = h;
          dragScroll.layoutHeight = h;
        }}
        scrollEventThrottle={16}
        className="flex-1 bg-surface"
        contentContainerClassName="w-full px-2.5 pt-4 sm:px-5"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <View className="mb-2 flex-row flex-wrap items-center gap-1">
            {breadcrumbs.map((crumb, i) => (
              <Pressable
                key={crumb.id}
                onPress={() => router.push(`/(app)/page/${crumb.id}`)}
                className="flex-row items-center gap-1"
              >
                {i > 0 ? <Muted className="text-sm">/</Muted> : null}
                <PageIcon icon={crumb.icon} size={14} />
                <Muted className="text-sm">{crumb.title || "Untitled"}</Muted>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View className="flex-row items-center gap-2.5">
          <Pressable
            onPress={() => setPickingIcon(true)}
            accessibilityRole="button"
            accessibilityLabel={page.icon ? "Change icon" : "Add icon"}
            hitSlop={6}
            className="h-11 w-11 shrink-0 items-center justify-center rounded-xl active:bg-surface-hover"
          >
            {page.icon ? (
              <PageIcon icon={page.icon} size={32} />
            ) : (
              <SmilePlus size={24} strokeWidth={1.5} color={colors.inkFaint} />
            )}
          </Pressable>

          <View className="min-w-0 flex-1">
            {editingTitle ? (
              <Input
                value={title}
                onChangeText={setTitle}
                placeholder="Untitled"
                onBlur={() => commitTitle(false)}
                onSubmitEditing={() => commitTitle(true)}
                returnKeyType="next"
                autoFocus
                className="h-12 font-semibold"
                style={{ fontSize: 34, ...(Platform.OS === "web" ? { lineHeight: 42 } : {}) }}
              />
            ) : (
              <Pressable onPress={startEditingTitle} accessibilityRole="button">
                <H1 className={isUntitled ? "text-inkFaint" : ""}>{page.title || "Untitled"}</H1>
              </Pressable>
            )}
          </View>

          <PageMenu pageId={page.id} />
        </View>

        <IconPicker
          open={pickingIcon}
          pageId={page.id}
          onClose={() => setPickingIcon(false)}
          onPick={(icon) => setIcon.mutate(icon)}
        />

        <ErrorBanner message={rename.error?.message ?? null} />

        <View className="mt-4">
          <Editor
            ref={editorRef}
            pageId={page.id}
            initialBlocks={blocks}
            onFormatBarChange={Platform.OS !== "web" ? handleFormatBarChange : undefined}
          />
        </View>

        {/* Blank white area directly below the blocks: tap anywhere to create a new block. */}
        <Pressable
          onPress={() => editorRef.current?.appendParagraph()}
          accessible={false}
          focusable={false}
          className="min-h-40 w-full flex-1"
        />

        <PageDatabases
          pageId={page.id}
          embeddedIds={blocks.flatMap((b) => (b.content.type === "database" ? [b.content.database_id] : []))}
        />

        <PageAttachments pageId={page.id} />

        <Pressable
          onPress={() => editorRef.current?.appendParagraph()}
          accessible={false}
          focusable={false}
          className="h-24 w-full"
        />
      </ScrollView>
      </View>

      {Platform.OS !== "web" && formatBar ? (
        <FormatToolbar
          variant="docked"
          activeMarks={formatBar.activeMarks}
          onToggle={formatBar.onToggle}
        />
      ) : null}
    </KeyboardAvoidingView>
    </View>
  );
}
