import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { adminApi } from "../../services/carequeue";
import { Button, Busy, Card, Heading, Page } from "../../components/Screen";
import { colors } from "../../theme";
import { useRealtime } from "../../context/RealtimeContext";
import InboxButton from "../../components/InboxButton";

const metrics = [
  ["totalCustomers", "Customers"],
  ["totalDoctors", "Doctors"],
  ["todayBookings", "Today’s bookings"],
  ["pendingLeaves", "Leave requests"],
];
export default function AdminHome() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { socket } = useRealtime();
  const load = useCallback(async () => {
    try {
      const result = await adminApi.dashboard();
      setDashboard(result);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => {
    if (!socket) return;
    const refresh = () => load();
    [
      "bookingCreated",
      "bookingCancelled",
      "bookingStatusUpdated",
      "leaveRequested",
      "leaveStatusUpdated",
    ].forEach((event) => socket.on(event, refresh));
    return () =>
      [
        "bookingCreated",
        "bookingCancelled",
        "bookingStatusUpdated",
        "leaveRequested",
        "leaveStatusUpdated",
      ].forEach((event) => socket.off(event, refresh));
  }, [socket, load]);
  return (
    <Page>
      <View style={s.top}>
        <Text style={s.brand}>CAREQUEUE · ADMIN</Text>
        <View style={s.actions}>
          <InboxButton textStyle={s.inbox} />
          <TouchableOpacity
            onPress={async () => {
              await logout();
              router.replace("/");
            }}
          >
            <Text style={s.inbox}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Heading
        eyebrow="CLINIC OVERVIEW"
        title={`Welcome, ${user?.name?.split(" ")[0] || "Admin"}`}
        subtitle="Monitor appointments, doctors, slots, and leave requests."
      />
      {loading ? (
        <Busy />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button title="Try again" onPress={load} />
        </Card>
      ) : (
        <View style={s.grid}>
          {metrics.map(([key, label]) => (
            <Card key={key} style={s.metric}>
              <Text style={s.value}>{dashboard?.[key] ?? 0}</Text>
              <Text style={s.label}>{label}</Text>
            </Card>
          ))}
        </View>
      )}
      <Card>
        <Text style={s.title}>Clinic management</Text>
        <Text style={s.body}>
          Manage doctor accounts, review upcoming bookings, and process time-off
          requests.
        </Text>
        <Button
          title="Review leave requests"
          onPress={() => router.push("/(admin)/leaves")}
        />
      </Card>
    </Page>
  );
}
const s = StyleSheet.create({
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  brand: {
    color: colors.green,
    fontSize: 10,
    letterSpacing: 1.1,
    fontWeight: "800",
  },
  actions: { flexDirection: "row", gap: 14 },
  inbox: { color: colors.green, fontWeight: "700", fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  metric: { flexGrow: 1, width: "47%" },
  value: { color: colors.ink, fontWeight: "800", fontSize: 23 },
  label: { color: colors.muted, fontSize: 11 },
  title: { color: colors.ink, fontWeight: "700", fontSize: 15 },
  body: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  error: { color: colors.red },
});
