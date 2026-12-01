import { View, Text, type TextStyle } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { extractText, type RichText } from "@notion-clone/shared";
import { getSharedPage } from "@/lib/api/permissions";
import { H1, Loading, Muted, ScrollScreen } from "@/components/ui";
import { HEADING_MARKS, HEADING_STYLES, runText } from "@/features/editor/richText";

const HEADING: Record<string, string> = {
  heading1: "text-2xl font-semibold",
  heading2: "text-xl font-semibold",
  heading3: "text-lg font-semibold",
};

function renderRuns(runs: RichText[]) {
  return runs.map((run, idx) => {
    let fontSize: number | undefined;
    let lineHeight: number | undefined;
    let fontWeight: TextStyle["fontWeight"];
    let fontStyle: TextStyle["fontStyle"];
    if (run.kind === "text" && run.marks) {
      for (const h of HEADING_MARKS) {
        if (run.marks.includes(h)) {
          fontSize = HEADING_STYLES[h].fontSize;
          lineHeight = HEADING_STYLES[h].lineHeight;
          fontWeight = HEADING_STYLES[h].fontWeight;
          break;
        }
      }
      if (run.marks.includes("bold")) fontWeight = "700";
      if (run.marks.includes("italic")) fontStyle = "italic";
    }
    const style: TextStyle = {
      ...(fontSize ? { fontSize } : {}),
      ...(lineHeight ? { lineHeight } : {}),
      ...(fontWeight ? { fontWeight } : {}),
      ...(fontStyle ? { fontStyle } : {}),
    };
    return (
      <Text key={idx} style={style}>
        {runText(run)}
      </Text>
    );
  });
}

/** Public, read-only view of a published page (plain text rendering). */
export default function SharedPage() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { data, isLoading, error } = useQuery({
    queryKey: ["shared", token],
    queryFn: () => getSharedPage(token!),
    enabled: !!token,
  });

  if (isLoading) return <Loading label="Loading page…" />;
  if (error || !data) {
    return (
      <View className="flex-1 items-center justify-center p-8">
        <Muted>This page is not available.</Muted>
      </View>
    );
  }

  return (
    <ScrollScreen>
      <View className="w-full gap-2 px-3 pt-5 sm:px-5">
        <H1>{`${data.page.icon ? `${data.page.icon} ` : ""}${data.page.title || "Untitled"}`}</H1>
        {data.blocks.map((b) => {
          const c = b.content;
          if ("rich_text" in c && Array.isArray(c.rich_text) && c.rich_text.length > 0) {
            return (
              <Text key={b.id} className={`text-ink ${HEADING[c.type] ?? "text-base"}`}>
                {c.type === "bulleted_list_item" ? "• " : null}
                {renderRuns(c.rich_text)}
              </Text>
            );
          }
          const text = extractText(c);
          return text ? (
            <Text key={b.id} className={`text-ink ${HEADING[c.type] ?? "text-base"}`}>
              {c.type === "bulleted_list_item" ? `• ${text}` : text}
            </Text>
          ) : null;
        })}
      </View>
    </ScrollScreen>
  );
}
