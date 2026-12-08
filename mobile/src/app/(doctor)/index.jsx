import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { doctorApi } from "../../services/carequeue";
import { Button, Busy, Card, Heading, Page } from "../../components/Screen";
import { colors } from "../../theme";
import { useRealtime } from "../../context/RealtimeContext";
import InboxButton from "../../components/InboxButton";

const stats = [
  ["todayAppointments", "Today"],
  ["upcomingAppointments", "Upcoming"],
  ["completedAppointments", "Completed"],
  ["pendingLeaves", "Pending leave"],
];
export default function DoctorHome() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const { socket } = useRealtime();
  const load = useCallback(async () => {
    try {
      const result = await doctorApi.dashboard();
      setDashboard(result);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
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
      "leaveStatusUpdated",
    ].forEach((event) => socket.on(event, refresh));
    return () =>
      [
        "bookingCreated",
        "bookingCancelled",
        "bookingStatusUpdated",
        "leaveStatusUpdated",
      ].forEach((event) => socket.off(event, refresh));
  }, [socket, load]);
  return (
    <Page>
      <View style={s.top}>
        <Text style={s.brand}>CAREQUEUE · DOCTOR</Text>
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
        eyebrow="CLINIC WORKSPACE"
        title={`Welcome, Dr. ${user?.name?.split(" ")[0] || ""}`}
        subtitle="Manage your queue, appointment times, and patient visits."
      />
      {busy ? (
        <Busy />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button title="Try again" onPress={load} />
        </Card>
      ) : (
        <View style={s.grid}>
          {stats.map(([key, label]) => (
            <Card key={key} style={s.stat}>
              <Text style={s.statValue}>{dashboard?.[key] ?? 0}</Text>
              <Text style={s.statLabel}>{label}</Text>
            </Card>
          ))}
        </View>
      )}
      <Card>
        <Text style={s.cardTitle}>Today’s queue</Text>
        <Text style={s.muted}>
          Open the queue to review patients in token order and advance the
          current turn.
        </Text>
        <Button
          title="View appointments"
          onPress={() => router.push("/(doctor)/appointments")}
        />
      </Card>
      <Card>
        <Text style={s.cardTitle}>Availability</Text>
        <Text style={s.muted}>
          Add appointment slots or temporarily close an existing slot.
        </Text>
        <Button
          title="Manage slots"
          secondary
          onPress={() => router.push("/(doctor)/availability")}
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
    letterSpacing: 1.1,
    fontWeight: "800",
    fontSize: 10,
  },
  actions: { flexDirection: "row", gap: 14 },
  inbox: { color: colors.green, fontSize: 12, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: { width: "48%", flexGrow: 1 },
  statValue: { color: colors.ink, fontSize: 24, fontWeight: "800" },
  statLabel: { color: colors.muted, fontSize: 11 },
  cardTitle: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  error: { color: colors.red },
});
