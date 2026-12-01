import { SafeAreaView } from "react-native-safe-area-context";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from "react-native";
import { FileText } from "lucide-react-native";
import { colors } from "@/lib/theme";

export function Screen({
  children,
  centered = false,
  className = "",
  ...rest
}: ViewProps & { children: React.ReactNode; centered?: boolean; className?: string }) {
  return (
    <SafeAreaView
      className={`flex-1 bg-surface ${centered ? "items-center justify-center" : ""} ${className}`}
      {...rest}
    >
      {children}
    </SafeAreaView>
  );
}

export function ScrollScreen({
  children,
  className = "",
  contentClassName = "",
}: {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <ScrollView className={`flex-1 bg-surface ${className}`} contentContainerClassName={`p-5 ${contentClassName}`}>
      {children}
    </ScrollView>
  );
}

export function H1({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Text
      role="heading"
      aria-level={1}
      className={`text-[34px] font-semibold leading-[42px] text-ink ${className}`}
    >
      {children}
    </Text>
  );
}

export function H2({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-2xl font-medium text-ink ${className}`}>{children}</Text>;
}

export function Muted({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[17px] text-inkLight ${className}`}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  loading,
  className = "",
}: {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const variantClass = {
    primary: "bg-accent",
    secondary: "bg-surface-hover",
    ghost: "bg-transparent",
    danger: "bg-danger",
  }[variant];
  const textClass = variant === "primary" || variant === "danger" ? "text-white" : "text-ink";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled || loading) }}
      className={`h-11 items-center justify-center rounded-md px-3.5 ${variantClass} ${disabled ? "opacity-50" : ""} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" || variant === "danger" ? "#fff" : colors.ink} />
      ) : (
        <Text className={`text-[17px] font-medium ${textClass}`}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Input({
  className = "",
  style,
  multiline,
  ...props
}: TextInputProps & { className?: string }) {
  // On native single-line TextInput, omit Tailwind's bundled lineHeight so iOS
  // UITextField does not shift the baseline downward and clip the bottom half.
  const baseTextClass = Platform.OS === "web" || multiline ? "text-[19px]" : "";
  const nativeStyle =
    Platform.OS !== "web" && !multiline
      ? {
          fontSize: 19,
          paddingVertical: 0,
          textAlignVertical: "center" as const,
          includeFontPadding: false,
        }
      : undefined;
  return (
    <TextInput
      placeholderTextColor={colors.placeholder}
      selectionColor={colors.accent}
      cursorColor={colors.accent}
      multiline={multiline}
      className={`h-12 rounded-lg border border-border bg-surface px-3 ${baseTextClass} text-ink ${className}`}
      style={[nativeStyle, style]}
      {...props}
    />
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center gap-3 p-8">
      <ActivityIndicator color={colors.accent} />
      <Muted>{label}</Muted>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message?: string;
  action?: React.ReactNode;
}) {
  return (
    <View className="items-center justify-center gap-2 px-6 py-14">
      <Text className="text-lg font-medium text-ink">{title}</Text>
      {message ? <Muted className="text-center">{message}</Muted> : null}
      {action}
    </View>
  );
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View className="mb-4 rounded-lg bg-red-50 px-3 py-2">
      <Text className="text-sm text-danger">{message}</Text>
    </View>
  );
}

/** Fallback page icon, used when a page has no emoji. */
export function PageGlyph({ size = 16 }: { size?: number }) {
  return <FileText size={size} strokeWidth={1.5} color={colors.inkFaint} />;
}

export function Keycap({ children }: { children: React.ReactNode }) {
  return (
    <View className="rounded border border-border bg-surface px-1">
      <Text className="text-xs text-inkLight" style={{ fontVariant: ["tabular-nums"] }}>
        {children}
      </Text>
    </View>
  );
}

export function Divider() {
  return <View className="h-px w-full bg-border" />;
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      className={`mr-2 justify-center rounded-md px-2.5 py-1 ${active ? "bg-accent" : "bg-surface-hover"}`}
    >
      <Text className={`text-xs font-medium ${active ? "text-white" : "text-ink"}`}>{label}</Text>
    </Pressable>
  );
}
