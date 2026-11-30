import { useState } from "react";
import { View } from "react-native";
import { Link, Redirect, router } from "expo-router";
import { useTurnstile } from "@/hooks/useTurnstile";
import { useSession } from "@/lib/session";
import { Button, ErrorBanner, H1, Input, Muted, Screen } from "@/components/ui";

export default function LoginScreen() {
  const { user, signIn, loading, error } = useSession();
  const turnstile = useTurnstile();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (user) return <Redirect href="/(app)/" />;

  const submit = async () => {
    if (turnstile.pending) return;
    try {
      await signIn(email.trim(), password, turnstile.token);
      router.replace("/(app)/");
    } catch {
      // Error is surfaced by the store.
      turnstile.reset();
    }
  };

  return (
    <Screen centered className="px-6">
      <View className="w-full max-w-sm gap-5">
        <View>
          <H1>Sign in</H1>
          <Muted className="mt-2">Use your workspace account</Muted>
        </View>
        <ErrorBanner message={error} />
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          accessibilityLabel="Email"
          textContentType="emailAddress"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          accessibilityLabel="Password"
          textContentType="password"
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={submit}
        />
        {turnstile.widget}
        <Button title="Sign in" onPress={submit} loading={loading} disabled={turnstile.pending} />
        <View className="flex-row justify-center gap-1">
          <Muted>No account?</Muted>
          <Link href="/register" className="text-sm font-medium text-accent">
            Sign up
          </Link>
        </View>
        <Link href="/(app)/" className="mt-2 self-center py-2 text-sm text-inkLight">
          Continue without an account
        </Link>
      </View>
    </Screen>
  );
}
