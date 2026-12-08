import { useState } from "react";
import { Link } from "expo-router";
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { authApi } from "../../services/carequeue";
import { colors } from "../../theme";
import { Button, ErrorText } from "../../components/Screen";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    setBusy(true);
    setError("");
    try {
      await authApi.requestPasswordReset(email.trim().toLowerCase());
      setSent(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={s.screen}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Link href="/(auth)/login" style={s.back}>
          ‹ Back to sign in
        </Link>
        <View style={s.content}>
          <Text style={s.eyebrow}>ACCOUNT ACCESS</Text>
          <Text style={s.title}>Reset your password</Text>
          <Text style={s.body}>
            Enter your account email and we’ll send instructions if it matches
            an active account.
          </Text>
          {sent ? (
            <>
              <Text style={s.notice}>
                If an active account uses that email, reset instructions have
                been sent. Open the email link to continue.
              </Text>
              <Text style={s.body}>
                If the link opens the website, you can also paste the token
                here:
              </Text>
              <Link
                href={{ pathname: "/(auth)/reset-password" }}
                style={s.link}
              >
                Enter reset token
              </Link>
            </>
          ) : (
            <>
              <Text style={s.label}>Email address</Text>
              <TextInput
                style={s.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              <ErrorText>{error}</ErrorText>
              <Button
                title={busy ? "Sending…" : "Send reset instructions"}
                onPress={submit}
                disabled={busy || !email}
              />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  screen: { flex: 1, padding: 25 },
  back: { color: colors.green, fontSize: 13, fontWeight: "700" },
  content: { flex: 1, justifyContent: "center", gap: 13 },
  eyebrow: {
    color: colors.green,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  title: { color: colors.ink, fontSize: 30, fontWeight: "700" },
  body: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  label: { color: "#34494f", fontSize: 12, fontWeight: "600" },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 13,
    color: colors.ink,
  },
  notice: {
    color: colors.green,
    padding: 12,
    backgroundColor: colors.pale,
    borderRadius: 9,
    fontSize: 13,
    lineHeight: 19,
  },
  link: { color: colors.green, fontWeight: "700" },
});
