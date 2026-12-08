import { useState } from "react";
import { Link, router, useLocalSearchParams } from "expo-router";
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

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams();
  const [token, setToken] = useState(String(params.token || ""));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await authApi.resetPassword(token.trim(), password);
      router.replace("/(auth)/login");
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
          <Text style={s.title}>Choose a new password</Text>
          <Text style={s.body}>
            Paste the 64-character reset token from your email link and enter a
            new password.
          </Text>
          <Text style={s.label}>Reset token</Text>
          <TextInput
            style={[s.input, s.token]}
            value={token}
            onChangeText={setToken}
            autoCapitalize="none"
            autoCorrect={false}
            multiline
            placeholder="Paste reset token"
          />
          <Text style={s.label}>New password</Text>
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            placeholder="At least 8 characters"
          />
          <Text style={s.label}>Confirm new password</Text>
          <TextInput
            style={s.input}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Enter it again"
          />
          <ErrorText>{error}</ErrorText>
          <Button
            title={busy ? "Updating…" : "Set new password"}
            onPress={submit}
            disabled={
              busy ||
              !/^[a-f\d]{64}$/i.test(token.trim()) ||
              password.length < 8 ||
              !confirmPassword
            }
          />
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
  title: { color: colors.ink, fontSize: 28, fontWeight: "700" },
  body: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  label: { color: "#34494f", fontSize: 12, fontWeight: "600" },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 13,
    color: colors.ink,
  },
  token: { minHeight: 80, textAlignVertical: "top", paddingTop: 10 },
});
