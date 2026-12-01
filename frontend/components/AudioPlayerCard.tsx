import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, Text, View, type GestureResponderEvent } from "react-native";
import { Download, Pause, Play, Trash2, Volume2 } from "lucide-react-native";
import type { AudioPlayer } from "expo-audio";
import type { AttachmentInfo } from "@/lib/data/attachments";
import { resolvePlayableAttachmentUri } from "@/lib/api/uploads";
import { friendlyError } from "@/lib/friendlyError";
import { colors } from "@/lib/theme";
import { useToast } from "@/stores/toast";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

interface AudioPlayerCardProps {
  pageId: string;
  file: AttachmentInfo;
  signedIn: boolean;
  onOpen: () => void;
  onDelete: () => void;
}

export function AudioPlayerCard({
  pageId,
  file,
  signedIn,
  onOpen,
  onDelete,
}: AudioPlayerCardProps) {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [barWidth, setBarWidth] = useState(0);

  const webAudioRef = useRef<HTMLAudioElement | null>(null);
  const nativePlayerRef = useRef<AudioPlayer | null>(null);
  const nativeSubRef = useRef<{ remove: () => void } | null>(null);
  const revokeRef = useRef<(() => void) | undefined>(undefined);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (webAudioRef.current) {
        webAudioRef.current.pause();
        webAudioRef.current.src = "";
        webAudioRef.current = null;
      }
      nativeSubRef.current?.remove();
      nativeSubRef.current = null;
      try {
        nativePlayerRef.current?.remove();
      } catch {
        // Ignore teardown errors if native module was already released.
      }
      nativePlayerRef.current = null;
      revokeRef.current?.();
      revokeRef.current = undefined;
    };
  }, []);

  async function ensurePlayerLoaded(): Promise<boolean> {
    if (Platform.OS === "web") {
      if (webAudioRef.current) return true;
      const { uri, revoke } = await resolvePlayableAttachmentUri(pageId, file);
      if (!mountedRef.current) {
        revoke?.();
        return false;
      }
      revokeRef.current = revoke;
      const audio = new window.Audio(uri);
      audio.preload = "metadata";
      audio.addEventListener("loadedmetadata", () => {
        if (mountedRef.current && Number.isFinite(audio.duration)) setDuration(audio.duration);
      });
      audio.addEventListener("timeupdate", () => {
        if (mountedRef.current) setCurrentTime(audio.currentTime);
      });
      audio.addEventListener("play", () => {
        if (mountedRef.current) setPlaying(true);
      });
      audio.addEventListener("pause", () => {
        if (mountedRef.current) setPlaying(false);
      });
      audio.addEventListener("ended", () => {
        if (mountedRef.current) {
          setPlaying(false);
          setCurrentTime(0);
        }
      });
      audio.addEventListener("error", () => {
        if (mountedRef.current) {
          setPlaying(false);
          showToast("Could not play this audio file");
        }
      });
      webAudioRef.current = audio;
      return true;
    }

    if (nativePlayerRef.current) return true;
    const { uri } = await resolvePlayableAttachmentUri(pageId, file);
    if (!mountedRef.current) return false;

    const expoAudio = await import("expo-audio");
    await expoAudio.setAudioModeAsync({ playsInSilentMode: true });
    const player = expoAudio.createAudioPlayer(uri, { updateInterval: 200 });
    const sub = player.addListener("playbackStatusUpdate", (status) => {
      if (!mountedRef.current) return;
      setPlaying(status.playing);
      setCurrentTime(status.currentTime ?? 0);
      if (status.duration > 0) setDuration(status.duration);
      if (status.didJustFinish) {
        setPlaying(false);
        setCurrentTime(0);
        void player.seekTo(0).catch(() => {});
      }
    });
    nativePlayerRef.current = player;
    nativeSubRef.current = sub;
    return true;
  }

  async function togglePlay() {
    if (loading) return;
    if (playing) {
      if (Platform.OS === "web") {
        webAudioRef.current?.pause();
      } else {
        nativePlayerRef.current?.pause();
      }
      setPlaying(false);
      return;
    }

    setLoading(true);
    try {
      const ready = await ensurePlayerLoaded();
      if (!ready) return;
      if (Platform.OS === "web") {
        const audio = webAudioRef.current;
        if (audio) {
          if (audio.ended || (audio.duration > 0 && audio.currentTime >= audio.duration)) {
            audio.currentTime = 0;
          }
          await audio.play();
        }
      } else {
        const player = nativePlayerRef.current;
        if (player) {
          if (duration > 0 && currentTime >= duration - 0.1) {
            await player.seekTo(0);
          }
          player.play();
        }
      }
    } catch (err) {
      const msg = friendlyError(err, "Could not play audio");
      if (Platform.OS !== "web" && /ExpoAudio|native module/i.test(String(err))) {
        showToast("Rebuild the native app for inline audio, opening file instead");
        onOpen();
      } else {
        showToast(msg);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }

  function handleSeek(e: GestureResponderEvent) {
    if (barWidth <= 0 || duration <= 0) return;
    const ne = e.nativeEvent as unknown as { locationX?: number; offsetX?: number };
    const x =
      typeof ne.locationX === "number"
        ? ne.locationX
        : typeof ne.offsetX === "number"
          ? ne.offsetX
          : 0;
    const ratio = Math.max(0, Math.min(1, x / barWidth));
    const target = ratio * duration;
    setCurrentTime(target);
    if (Platform.OS === "web") {
      if (webAudioRef.current) webAudioRef.current.currentTime = target;
    } else if (nativePlayerRef.current) {
      void nativePlayerRef.current.seekTo(target).catch(() => {});
    }
  }

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  return (
    <View className="gap-2 rounded-xl border border-border bg-surface-hover/50 p-3">
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={() => void togglePlay()}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel={playing ? `Pause ${file.file_name}` : `Play ${file.file_name}`}
          className="h-10 w-10 items-center justify-center rounded-full bg-accent active:opacity-80"
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : playing ? (
            <Pause size={18} strokeWidth={2} color="#fff" fill="#fff" />
          ) : (
            <Play size={18} strokeWidth={2} color="#fff" fill="#fff" style={{ marginLeft: 2 }} />
          )}
        </Pressable>

        <View className="min-w-0 flex-1">
          <View className="flex-row items-center gap-1.5">
            <Volume2 size={14} strokeWidth={1.75} color={colors.inkLight} />
            <Text numberOfLines={1} className="flex-1 text-base font-medium text-ink">
              {file.file_name}
            </Text>
          </View>
          <View className="mt-1 flex-row items-center justify-between">
            <Text
              className="text-xs text-inkLight"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {`${formatTime(currentTime)} / ${duration > 0 ? formatTime(duration) : "--:--"}`}
            </Text>
            <Text className="text-xs text-inkFaint">{`${Math.ceil(file.size_bytes / 1024)} KB`}</Text>
          </View>
        </View>

        <Pressable
          onPress={onOpen}
          accessibilityRole="button"
          accessibilityLabel={`Download ${file.file_name}`}
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-md active:bg-surface-hover"
        >
          <Download size={16} strokeWidth={1.5} color={colors.inkLight} />
        </Pressable>

        {signedIn ? (
          <Pressable
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${file.file_name}`}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center rounded-md active:bg-surface-hover"
          >
            <Trash2 size={16} strokeWidth={1.5} color={colors.inkLight} />
          </Pressable>
        ) : null}
      </View>

      <Pressable
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        onPress={handleSeek}
        accessibilityRole="adjustable"
        accessibilityLabel={`Seek ${file.file_name}`}
        hitSlop={{ top: 8, bottom: 8 }}
        className="h-2 w-full justify-center overflow-hidden rounded-full bg-border"
      >
        <View
          className="h-full rounded-full bg-accent"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </Pressable>
    </View>
  );
}
