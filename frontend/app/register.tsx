import { useState } from "react";
import { View } from "react-native";
import { Link, Redirect, router } from "expo-router";
import { useTurnstile } from "@/hooks/useTurnstile";
import { useSession } from "@/lib/session";
import { Button, ErrorBanner, H1, Input, Muted, Screen } from "@/components/ui";

export default function RegisterScreen() {
  const { user, signUp, loading, error } = useSession();
  const [name, setName] = useState("");
  const turnstile = useTurnstile();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (user) return <Redirect href="/(app)/" />;

  const submit = async () => {
    if (turnstile.pending) return;
    try {
      await signUp(email.trim(), password, name.trim() || undefined, turnstile.token);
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
          <H1>Create account</H1>
          <Muted className="mt-1">Start your own workspace.</Muted>
        </View>
        <ErrorBanner message={error} />
        <Input value={name} onChangeText={setName} placeholder="Name (optional)" />
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          accessibilityLabel="Email"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <Input
          value={password}
          onChangeText={setPassword}
          placeholder="Password (8+ characters)"
          accessibilityLabel="Password"
          secureTextEntry
          autoComplete="new-password"
          onSubmitEditing={submit}
        />
        {turnstile.widget}
        <Button title="Create account" onPress={submit} loading={loading} disabled={turnstile.pending} />
        <View className="flex-row justify-center gap-1">
          <Muted>Already have an account?</Muted>
          <Link href="/login" className="text-sm font-medium text-accent">
            Sign in
          </Link>
        </View>
        <Link href="/(app)/" className="mt-2 self-center text-sm text-inkFaint">
          Continue without an account
        </Link>
      </View>
    </Screen>
  );
}
