import { router } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useNotifications } from "../context/NotificationContext";
import { colors } from "../theme";

export default function InboxButton({ textStyle }) {
  const { unreadCount } = useNotifications();
  const countLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <View style={styles.wrap}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={
          unreadCount ? `Inbox, ${unreadCount} unread` : "Inbox"
        }
        onPress={() => router.push("/notifications")}
      >
        <Text style={[styles.label, textStyle]}>Inbox</Text>
      </TouchableOpacity>
      {unreadCount > 0 ? (
        <View style={styles.badge} accessibilityLabel={`${countLabel} unread`}>
          <Text style={styles.badgeText}>{countLabel}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "relative", justifyContent: "center" },
  label: { color: colors.green, fontSize: 12, fontWeight: "700" },
  badge: {
    position: "absolute",
    top: -7,
    right: -12,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: colors.red,
  },
  badgeText: { color: colors.white, fontSize: 9, fontWeight: "800" },
});
