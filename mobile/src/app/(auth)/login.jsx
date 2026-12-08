import { useState } from "react";
import { Link, Redirect, router } from "expo-router";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";
import { Button, ErrorText } from "../../components/Screen";

export default function LoginScreen() {
  const { user, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Redirect href="/" />;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await login(email, password);
      router.replace("/");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView
        style={s.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={s.brand}>
          <View style={s.mark}>
            <Text style={s.markText}>+</Text>
          </View>
          <Text style={s.brandText}>CareQueue</Text>
        </View>
        <View style={s.content}>
          <Text style={s.eyebrow}>WELCOME BACK</Text>
          <Text style={s.title}>Your care, in one place.</Text>
          <Text style={s.subtitle}>
            Sign in to manage appointments and stay in the loop.
          </Text>
          <View style={s.form}>
            <Text style={s.label}>Email address</Text>
            <TextInput
              style={s.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor="#9aa7a7"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
            <Text style={s.label}>Password</Text>
            <TextInput
              style={s.input}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor="#9aa7a7"
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
            />
            <ErrorText>{error}</ErrorText>
            <Button
              title={busy ? "Signing in…" : "Sign in"}
              onPress={submit}
              disabled={busy || !email || !password}
            />
          </View>
          <View style={s.switch}>
            <Text style={s.switchText}>New to CareQueue? </Text>
            <Link href="/(auth)/register" style={s.link}>
              Create account
            </Link>
          </View>
          <Link href="/(auth)/forgot-password" style={s.forgot}>
            Forgot password?
          </Link>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: 25,
    paddingTop: 48,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.pale,
    alignItems: "center",
    justifyContent: "center",
  },
  markText: {
    fontSize: 25,
    fontWeight: "500",
    color: colors.green,
    lineHeight: 28,
  },
  brandText: {
    color: colors.ink,
    fontSize: 19,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  content: { flex: 1, justifyContent: "center", paddingBottom: 40 },
  eyebrow: {
    color: colors.green,
    fontSize: 10,
    letterSpacing: 1.6,
    fontWeight: "800",
    marginBottom: 12,
  },
  title: {
    color: colors.ink,
    fontSize: 32,
    lineHeight: 39,
    fontWeight: "700",
    letterSpacing: -0.9,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 29,
  },
  form: { gap: 11 },
  label: { color: "#34494f", fontWeight: "600", fontSize: 12, marginTop: 4 },
  input: {
    height: 49,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: "#fff",
  },
  switch: { flexDirection: "row", justifyContent: "center", marginTop: 25 },
  switchText: { color: colors.muted, fontSize: 13 },
  link: { color: colors.green, fontSize: 13, fontWeight: "700" },
  forgot: {
    color: colors.muted,
    textAlign: "center",
    marginTop: 22,
    fontSize: 13,
  },
});
