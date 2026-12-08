import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../theme";

export function Page({ children, scroll = true }) {
  const Container = scroll ? ScrollView : View;
  return (
    <SafeAreaView style={styles.page} edges={["top", "left", "right"]}>
      <Container
        style={styles.page}
        contentContainerStyle={scroll ? styles.content : undefined}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </Container>
    </SafeAreaView>
  );
}

export function Heading({ eyebrow, title, subtitle }) {
  return (
    <View style={styles.heading}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      activeOpacity={0.85}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Busy({ label = "Loading…" }) {
  return (
    <View style={styles.busy}>
      <ActivityIndicator color={colors.green} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function ErrorText({ children }) {
  return children ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {children}
    </Text>
  ) : null;
}

export function RealtimeStatus({ state }) {
  const connected = state === "connected";
  const message = connected
    ? "Live updates connected"
    : state === "connecting" || state === "reconnecting"
      ? "Reconnecting live updates…"
      : "Live updates unavailable";

  return (
    <View style={styles.realtimeStatus} accessibilityLabel={message}>
      <View
        style={[
          styles.realtimeDot,
          connected ? styles.realtimeDotConnected : styles.realtimeDotOffline,
        ]}
      />
      <Text style={styles.realtimeText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 22, paddingTop: 30, paddingBottom: 42, gap: 16 },
  heading: { gap: 7, marginBottom: 5 },
  eyebrow: {
    color: colors.green,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  title: {
    color: colors.ink,
    fontSize: 29,
    fontWeight: "700",
    letterSpacing: -0.7,
  },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  card: {
    backgroundColor: colors.white,
    padding: 17,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.line,
    gap: 10,
  },
  button: {
    minHeight: 48,
    borderRadius: 11,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: "700" },
  secondaryButton: { backgroundColor: colors.pale },
  secondaryText: { color: colors.green },
  disabled: { opacity: 0.55 },
  busy: { padding: 28, alignItems: "center", gap: 10 },
  muted: { color: colors.muted, fontSize: 14 },
  error: {
    color: colors.red,
    backgroundColor: "#fff2ef",
    borderColor: "#f3c6c1",
    borderWidth: 1,
    borderRadius: 9,
    padding: 12,
    fontSize: 13,
  },
  realtimeStatus: { flexDirection: "row", alignItems: "center", gap: 7 },
  realtimeDot: { width: 7, height: 7, borderRadius: 4 },
  realtimeDotConnected: { backgroundColor: colors.green },
  realtimeDotOffline: { backgroundColor: "#c38a28" },
  realtimeText: { color: colors.muted, fontSize: 11 },
});
