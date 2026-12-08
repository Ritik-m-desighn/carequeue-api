import { useCallback, useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { customerApi } from "../../services/carequeue";
import { useRealtime } from "../../context/RealtimeContext";
import {
  Button,
  Busy,
  Card,
  Heading,
  Page,
  RealtimeStatus,
} from "../../components/Screen";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";

export default function AppointmentsScreen() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [queueId, setQueueId] = useState("");
  const [queue, setQueue] = useState(null);
  const { socket, state: realtimeState } = useRealtime();
  const load = useCallback(async () => {
    try {
      const rows = await customerApi.appointments();
      setItems(rows);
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
  useEffect(() => {
    if (!socket || !queueId) return;
    const refreshQueue = (event) => {
      const item = items.find((booking) => booking._id === queueId);
      if (item && (!event?.doctorId || event.doctorId === item.doctorId?._id))
        customerApi
          .queue(queueId)
          .then(setQueue)
          .catch(() => {});
    };
    socket.on("queueUpdated", refreshQueue);
    return () => socket.off("queueUpdated", refreshQueue);
  }, [socket, queueId, items]);
  async function showQueue(item) {
    if (queueId === item._id) {
      setQueueId("");
      return;
    }
    setQueueId(item._id);
    setQueue(null);
    try {
      setQueue(await customerApi.queue(item._id));
    } catch (e) {
      Alert.alert("Queue status unavailable", e.message);
    }
  }
  function confirmCancel(item) {
    Alert.alert(
      "Cancel appointment?",
      `Cancel your visit with Dr. ${item.doctorId?.name || "your doctor"} on ${formatDate(item.appointmentDate)}?`,
      [
        { text: "Keep appointment", style: "cancel" },
        {
          text: "Cancel booking",
          style: "destructive",
          onPress: async () => {
            try {
              await customerApi.cancel(item._id);
              await load();
            } catch (e) {
              Alert.alert("Could not cancel", e.message);
            }
          },
        },
      ],
    );
  }
  return (
    <Page scroll>
      <Heading
        eyebrow="YOUR CARE"
        title="My appointments"
        subtitle="Review bookings, appointment times, and queue tokens."
      />
      <RealtimeStatus state={realtimeState} />
      {loading ? (
        <Busy label="Loading your appointments…" />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button title="Try again" onPress={load} />
        </Card>
      ) : items.length ? (
        items.map((item) => (
          <Card key={item._id}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>DOCTOR</Text>
                <Text style={s.doctor}>
                  Dr. {item.doctorId?.name || "Doctor"}
                </Text>
                <Text style={s.muted}>
                  {item.doctorId?.specialization || "Healthcare provider"}
                </Text>
              </View>
              <Text
                style={[
                  s.status,
                  item.status === "confirmed" ? s.confirmed : s.other,
                ]}
              >
                {(item.status || "confirmed").replaceAll("_", " ")}
              </Text>
            </View>
            <View style={s.details}>
              <Text style={s.detail}>▣ {formatDate(item.appointmentDate)}</Text>
              <Text style={s.detail}>
                ◷ {item.slotId?.startTime || "—"} –{" "}
                {item.slotId?.endTime || "—"}
              </Text>
              <Text style={s.detail}>
                ⌖ {item.doctorId?.clinicName || "Clinic details unavailable"}
              </Text>
            </View>
            <View style={s.token}>
              <Text style={s.tokenLabel}>QUEUE TOKEN</Text>
              <Text style={s.tokenValue}>#{item.tokenNumber}</Text>
            </View>
            {item.status === "confirmed" ? (
              <View style={s.actions}>
                <TouchableOpacity
                  onPress={() => showQueue(item)}
                  style={s.action}
                >
                  <Text style={s.actionText}>
                    {queueId === item._id ? "Hide queue" : "Track queue"}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    router.push({
                      pathname: "/reschedule/[bookingId]",
                      params: {
                        bookingId: item._id,
                        doctorId: item.doctorId?._id,
                        currentSlotId: item.slotId?._id,
                      },
                    })
                  }
                  style={s.action}
                >
                  <Text style={s.actionText}>Reschedule</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => confirmCancel(item)}
                  style={[s.action, s.cancel]}
                >
                  <Text style={s.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {queueId === item._id ? (
              <View style={s.queue}>
                <Text style={s.queueState}>
                  {queue?.queueState
                    ? queue.queueState.replaceAll("_", " ")
                    : queue
                      ? "Queue information loaded"
                      : "Loading queue…"}
                </Text>
                {queue ? (
                  <Text style={s.muted}>
                    Now serving #{queue.currentTokenNumber} ·{" "}
                    {queue.peopleAhead}{" "}
                    {queue.peopleAhead === 1 ? "person" : "people"} ahead
                  </Text>
                ) : null}
              </View>
            ) : null}
          </Card>
        ))
      ) : (
        <Card>
          <Text style={s.doctor}>No appointments yet</Text>
          <Text style={s.muted}>
            Your confirmed bookings and queue tokens will appear here.
          </Text>
          <Button
            title="Find an appointment"
            onPress={() => router.push("/(customer)/book")}
          />
        </Card>
      )}
    </Page>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  label: {
    color: colors.green,
    letterSpacing: 1.1,
    fontSize: 9,
    fontWeight: "800",
    marginBottom: 5,
  },
  doctor: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 4,
  },
  muted: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  status: {
    textTransform: "capitalize",
    borderRadius: 16,
    paddingVertical: 5,
    paddingHorizontal: 9,
    overflow: "hidden",
    fontSize: 10,
    fontWeight: "700",
  },
  confirmed: { color: colors.green, backgroundColor: colors.pale },
  other: { color: colors.muted, backgroundColor: "#edf0f0" },
  details: {
    borderTopColor: colors.line,
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 3,
    gap: 7,
  },
  detail: { color: "#52676b", fontSize: 12 },
  token: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f3f8f6",
    borderRadius: 10,
    padding: 11,
  },
  tokenLabel: {
    color: colors.green,
    fontSize: 9,
    letterSpacing: 1,
    fontWeight: "800",
  },
  tokenValue: { color: colors.ink, fontSize: 18, fontWeight: "800" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  action: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.pale,
  },
  actionText: { color: colors.green, fontSize: 11, fontWeight: "700" },
  cancel: { backgroundColor: "#fff2ef" },
  cancelText: { color: colors.red, fontSize: 11, fontWeight: "700" },
  queue: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
  error: { color: colors.red, fontSize: 13 },
});
