import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useRealtime } from "../context/RealtimeContext";
import { colors } from "../theme";

export default function RealtimeNotificationToast() {
  const { socket } = useRealtime();
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (!socket) return undefined;

    const showNotification = (nextNotification) =>
      setNotification(nextNotification);
    socket.on("notificationCreated", showNotification);
    return () => socket.off("notificationCreated", showNotification);
  }, [socket]);

  useEffect(() => {
    if (!notification) return undefined;
    const timeout = setTimeout(() => setNotification(null), 6000);
    return () => clearTimeout(timeout);
  }, [notification]);

  if (!notification) return null;

  return (
    <View pointerEvents="box-none" style={styles.layer}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${notification.title}. Open inbox.`}
        onPress={() => {
          setNotification(null);
          router.push("/notifications");
        }}
        style={styles.toast}
      >
        <View style={styles.marker} />
        <View style={styles.copy}>
          <Text numberOfLines={1} style={styles.title}>
            {notification.title || "CareQueue update"}
          </Text>
          <Text numberOfLines={2} style={styles.message}>
            {notification.message || "Open your inbox to see the update."}
          </Text>
          <Text style={styles.action}>Tap to open inbox</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    elevation: 100,
    paddingHorizontal: 16,
    paddingTop: 56,
  },
  toast: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    shadowColor: "#142b2d",
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
  },
  marker: {
    width: 9,
    height: 9,
    marginTop: 4,
    borderRadius: 5,
    backgroundColor: colors.green,
  },
  copy: { flex: 1, gap: 4 },
  title: { color: colors.ink, fontSize: 13, fontWeight: "800" },
  message: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  action: { color: colors.green, fontSize: 10, fontWeight: "700" },
});
