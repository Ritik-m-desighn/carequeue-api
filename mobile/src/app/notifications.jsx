import { useCallback } from "react";
import { router, useFocusEffect } from "expo-router";
import { Alert, StyleSheet, Text, TouchableOpacity } from "react-native";
import { useNotifications } from "../context/NotificationContext";
import { Button, Busy, Card, Heading, Page } from "../components/Screen";
import { colors } from "../theme";

export default function NotificationsScreen() {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markRead,
    markAllRead,
  } = useNotifications();
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  async function handleMarkAll() {
    try {
      await markAllRead();
    } catch (e) {
      Alert.alert("Could not update notifications", e.message);
    }
  }

  async function handleMarkOne(item) {
    if (item.isRead) return;
    try {
      await markRead(item._id);
    } catch (e) {
      Alert.alert("Could not update notification", e.message);
    }
  }

  return (
    <Page>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={s.back}>‹ Back</Text>
      </TouchableOpacity>
      <Heading
        eyebrow="UPDATES"
        title="Notifications"
        subtitle={
          unreadCount
            ? `${unreadCount} unread update${unreadCount === 1 ? "" : "s"}.`
            : "You’re all caught up."
        }
      />
      {unreadCount > 0 ? (
        <Button title="Mark all as read" secondary onPress={handleMarkAll} />
      ) : null}
      {loading ? (
        <Busy label="Loading notifications…" />
      ) : error ? (
        <Card>
          <Text style={s.muted}>{error}</Text>
          <Button title="Try again" onPress={refresh} />
        </Card>
      ) : notifications.length ? (
        notifications.map((item) => (
          <TouchableOpacity
            key={item._id}
            activeOpacity={0.9}
            onPress={() => handleMarkOne(item)}
          >
            <Card style={[s.card, !item.isRead && s.unread]}>
              <Text style={s.title}>
                {item.title}
                {!item.isRead ? "  •" : ""}
              </Text>
              <Text style={s.muted}>{item.message}</Text>
              <Text style={s.date}>
                {new Date(item.createdAt).toLocaleString()}
              </Text>
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card>
          <Text style={s.title}>No notifications yet</Text>
          <Text style={s.muted}>
            Appointment and queue updates will appear here.
          </Text>
        </Card>
      )}
    </Page>
  );
}

const s = StyleSheet.create({
  back: { color: colors.green, fontSize: 14, fontWeight: "700" },
  card: { gap: 8 },
  unread: { borderColor: "#9ac9bd", backgroundColor: "#fbfefc" },
  title: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  date: { color: "#8a999a", fontSize: 10 },
});
