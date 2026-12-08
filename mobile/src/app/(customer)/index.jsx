import { useCallback, useEffect, useState } from "react";
import { Link, router, useFocusEffect } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { useRealtime } from "../../context/RealtimeContext";
import { customerApi } from "../../services/carequeue";
import {
  Button,
  Busy,
  Card,
  Page,
  RealtimeStatus,
} from "../../components/Screen";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";
import InboxButton from "../../components/InboxButton";

export default function CustomerHome() {
  const { user, logout } = useAuth();
  const { socket, state: realtimeState } = useRealtime();
  const [appointments, setAppointments] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const rows = await customerApi.appointments();
      setAppointments(rows);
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
      "connect",
      "bookingUpdated",
      "bookingCancelled",
      "bookingStatusUpdated",
    ].forEach((event) => socket.on(event, refresh));
    return () =>
      [
        "connect",
        "bookingUpdated",
        "bookingCancelled",
        "bookingStatusUpdated",
      ].forEach((event) => socket.off(event, refresh));
  }, [socket, load]);
  const upcoming = appointments
    .filter((item) => item.status === "confirmed")
    .slice(0, 2);

  return (
    <Page scroll>
      <View style={s.top}>
        <View>
          <Text style={s.smallBrand}>CAREQUEUE</Text>
          <Text style={s.greeting}>
            Hello, {user?.name?.split(" ")[0] || "there"}
          </Text>
        </View>
        <View style={s.topActions}>
          <InboxButton textStyle={s.logoutText} />
          <TouchableOpacity
            style={s.logout}
            onPress={async () => {
              await logout();
              router.replace("/");
            }}
          >
            <Text style={s.logoutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </View>
      <RealtimeStatus state={realtimeState} />
      <View style={s.banner}>
        <Text style={s.bannerEyebrow}>SMART APPOINTMENTS, BETTER CARE</Text>
        <Text style={s.bannerTitle}>Your care journey, all in one place.</Text>
        <Text style={s.bannerBody}>
          Book confidently and keep every visit moving smoothly.
        </Text>
        <Button
          title="Find a doctor"
          onPress={() => router.push("/(customer)/book")}
        />
      </View>
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>Your upcoming visits</Text>
        <Link href="/(customer)/appointments" style={s.seeAll}>
          See all
        </Link>
      </View>
      {busy ? (
        <Busy label="Loading your appointments…" />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button title="Try again" secondary onPress={() => load()} />
        </Card>
      ) : upcoming.length ? (
        upcoming.map((item) => <VisitCard key={item._id} appointment={item} />)
      ) : (
        <Card>
          <Text style={s.emptyTitle}>Nothing scheduled yet</Text>
          <Text style={s.body}>
            When you book with a doctor, your appointment and queue token will
            show here.
          </Text>
          <Button
            title="Book an appointment"
            onPress={() => router.push("/(customer)/book")}
          />
        </Card>
      )}
      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>Quick access</Text>
      </View>
      <TouchableOpacity
        style={s.quick}
        onPress={() => router.push("/(customer)/appointments")}
      >
        <Text style={s.quickIcon}>▣</Text>
        <View style={{ flex: 1 }}>
          <Text style={s.quickTitle}>My appointments</Text>
          <Text style={s.body}>Review bookings and queue tokens</Text>
        </View>
        <Text style={s.arrow}>›</Text>
      </TouchableOpacity>
    </Page>
  );
}

function VisitCard({ appointment }) {
  const doctor = appointment.doctorId || {};
  const slot = appointment.slotId || {};
  return (
    <Card>
      <Text style={s.tag}>CONFIRMED · TOKEN #{appointment.tokenNumber}</Text>
      <Text style={s.visitTitle}>Dr. {doctor.name || "Doctor"}</Text>
      <Text style={s.body}>
        {doctor.specialization || "Healthcare provider"}
      </Text>
      <View style={s.meta}>
        <Text style={s.metaText}>
          ◷ {formatDate(appointment.appointmentDate)} ·{" "}
          {slot.startTime || "Time unavailable"}
        </Text>
        <Text style={s.metaText}>⌖ {doctor.clinicName || "Clinic"}</Text>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  top: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  topActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  smallBrand: {
    color: colors.green,
    fontSize: 9,
    letterSpacing: 1.8,
    fontWeight: "800",
  },
  greeting: {
    fontSize: 24,
    color: colors.ink,
    fontWeight: "700",
    marginTop: 4,
  },
  logout: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: 9,
  },
  logoutText: { color: "#486065", fontWeight: "600", fontSize: 12 },
  banner: {
    marginTop: 4,
    padding: 21,
    gap: 12,
    backgroundColor: "#123c40",
    borderRadius: 18,
  },
  bannerEyebrow: {
    color: "#91d4c2",
    fontSize: 9,
    letterSpacing: 1.3,
    fontWeight: "800",
  },
  bannerTitle: {
    color: "#f1faf8",
    fontSize: 23,
    lineHeight: 29,
    fontWeight: "700",
    maxWidth: 300,
  },
  bannerBody: {
    color: "#c2d5d4",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 5,
  },
  sectionHead: {
    marginTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "700" },
  seeAll: { color: colors.green, fontWeight: "700", fontSize: 12 },
  tag: {
    color: colors.green,
    letterSpacing: 0.9,
    fontSize: 9,
    fontWeight: "800",
  },
  visitTitle: { color: colors.ink, fontSize: 18, fontWeight: "700" },
  body: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  meta: {
    gap: 7,
    marginTop: 5,
    paddingTop: 11,
    borderTopColor: colors.line,
    borderTopWidth: 1,
  },
  metaText: { color: "#52676b", fontSize: 12 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: "700" },
  quick: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  quickIcon: {
    backgroundColor: colors.pale,
    color: colors.green,
    width: 36,
    height: 36,
    textAlign: "center",
    textAlignVertical: "center",
    overflow: "hidden",
    borderRadius: 10,
    fontWeight: "700",
    fontSize: 17,
  },
  quickTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 3,
  },
  arrow: { color: "#8da9a2", fontSize: 25 },
  error: { color: colors.red, fontSize: 13 },
});
