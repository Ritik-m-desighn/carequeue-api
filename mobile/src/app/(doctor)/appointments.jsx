import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { doctorApi } from "../../services/carequeue";
import { useRealtime } from "../../context/RealtimeContext";
import { Button, Busy, Card, Heading, Page } from "../../components/Screen";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [queueDate, setQueueDate] = useState("");
  const [currentToken, setCurrentToken] = useState(null);
  const { socket } = useRealtime();
  const load = useCallback(async () => {
    try {
      const [rows, queue] = await Promise.all([
        doctorApi.appointments(),
        doctorApi.queue(),
      ]);
      setAppointments(rows);
      setQueueDate(queue.date);
      setCurrentToken(queue.currentTokenNumber);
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
      "bookingRescheduled",
      "bookingStatusUpdated",
      "queueUpdated",
    ].forEach((event) => socket.on(event, refresh));
    return () =>
      [
        "bookingCreated",
        "bookingCancelled",
        "bookingRescheduled",
        "bookingStatusUpdated",
        "queueUpdated",
      ].forEach((event) => socket.off(event, refresh));
  }, [socket, load]);
  async function update(item, status) {
    try {
      await doctorApi.updateAppointment(item._id, status);
      await load();
    } catch (e) {
      Alert.alert("Could not update visit", e.message);
    }
  }
  const ordered = [...appointments].sort(
    (a, b) =>
      String(a.appointmentDate).localeCompare(String(b.appointmentDate)) ||
      a.tokenNumber - b.tokenNumber,
  );
  return (
    <Page>
      <Heading
        eyebrow="DOCTOR WORKSPACE"
        title="Patient visits"
        subtitle={
          queueDate
            ? `Today · ${formatDate(queueDate)} · Current token #${currentToken || 1}`
            : "Review your appointments and queue."
        }
      />
      {loading ? (
        <Busy label="Loading appointments…" />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button title="Try again" onPress={load} />
        </Card>
      ) : ordered.length ? (
        ordered.map((item) => (
          <Card key={item._id}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.customerId?.name || "Patient"}</Text>
                <Text style={s.muted}>{item.customerId?.email || ""}</Text>
              </View>
              <Text style={s.token}>#{item.tokenNumber}</Text>
            </View>
            <Text style={s.details}>
              {formatDate(item.appointmentDate)} ·{" "}
              {item.slotId?.startTime || "—"}–{item.slotId?.endTime || "—"}
            </Text>
            <Text style={s.status}>
              {(item.status || "confirmed").replaceAll("_", " ")}
            </Text>
            {item.status === "confirmed" &&
            item.appointmentDate === queueDate &&
            item.tokenNumber === currentToken ? (
              <View style={s.actions}>
                <TouchableOpacity
                  style={s.complete}
                  onPress={() => update(item, "completed")}
                >
                  <Text style={s.completeText}>Complete visit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.noShow}
                  onPress={() =>
                    Alert.alert(
                      "Mark no-show?",
                      "This advances the queue to the next patient.",
                      [
                        { text: "Keep", style: "cancel" },
                        {
                          text: "Mark no-show",
                          style: "destructive",
                          onPress: () => update(item, "no_show"),
                        },
                      ],
                    )
                  }
                >
                  <Text style={s.noShowText}>No-show</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </Card>
        ))
      ) : (
        <Card>
          <Text style={s.name}>No appointments yet</Text>
          <Text style={s.muted}>New bookings will appear here.</Text>
        </Card>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  muted: { color: colors.muted, fontSize: 12 },
  token: { color: colors.green, fontSize: 20, fontWeight: "800" },
  details: { color: "#52676b", fontSize: 12 },
  status: {
    textTransform: "capitalize",
    color: colors.green,
    fontSize: 11,
    fontWeight: "700",
  },
  actions: { flexDirection: "row", gap: 8 },
  complete: { borderRadius: 8, padding: 10, backgroundColor: colors.green },
  completeText: { color: colors.white, fontWeight: "700", fontSize: 11 },
  noShow: { borderRadius: 8, padding: 10, backgroundColor: "#fff2ef" },
  noShowText: { color: colors.red, fontWeight: "700", fontSize: 11 },
  error: { color: colors.red },
});
