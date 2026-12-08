import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
} from "react-native";
import { adminApi } from "../../services/carequeue";
import { Button, Busy, Card, Heading, Page } from "../../components/Screen";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";
import { useRealtime } from "../../context/RealtimeContext";

export default function AdminBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const { socket } = useRealtime();
  const load = useCallback(async () => {
    try {
      const rows = await adminApi.bookings();
      setBookings(rows);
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
      "bookingUpdated",
      "bookingStatusUpdated",
    ].forEach((event) => socket.on(event, refresh));
    return () =>
      [
        "bookingCreated",
        "bookingCancelled",
        "bookingUpdated",
        "bookingStatusUpdated",
      ].forEach((event) => socket.off(event, refresh));
  }, [socket, load]);
  const filtered = bookings.filter(
    (item) =>
      (status === "all" || item.status === status) &&
      (!date || item.appointmentDate === date) &&
      `${item.customerId?.name || ""} ${item.customerId?.email || ""} ${item.doctorId?.name || ""} ${item.doctorId?.specialization || ""} ${item.tokenNumber}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  async function cancel(item) {
    Alert.alert(
      "Cancel booking?",
      `Cancel ${item.customerId?.name || "this customer"}’s appointment?`,
      [
        { text: "Keep", style: "cancel" },
        {
          text: "Cancel",
          style: "destructive",
          onPress: async () => {
            try {
              await adminApi.cancelBooking(item._id);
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
    <Page>
      <Heading
        eyebrow="ADMIN WORKSPACE"
        title="Bookings"
        subtitle="Review customer visits and cancel bookings when needed."
      />
      <TextInput
        style={s.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Search patient or doctor"
        placeholderTextColor="#98a5a5"
      />
      <View style={s.filters}>
        {["all", "confirmed", "completed", "cancelled", "no_show"].map(
          (value) => (
            <TouchableOpacity key={value} onPress={() => setStatus(value)}>
              <Text style={[s.chip, status === value && s.chipOn]}>
                {value.replace("_", " ")}
              </Text>
            </TouchableOpacity>
          ),
        )}
      </View>
      <TextInput
        style={s.search}
        value={date}
        onChangeText={setDate}
        placeholder="Filter date: YYYY-MM-DD"
        placeholderTextColor="#98a5a5"
      />
      {date ? (
        <TouchableOpacity onPress={() => setDate("")}>
          <Text style={s.clear}>Clear date filter</Text>
        </TouchableOpacity>
      ) : null}
      {loading ? (
        <Busy />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button title="Try again" onPress={load} />
        </Card>
      ) : filtered.length ? (
        filtered.map((item) => (
          <Card key={item._id}>
            <View style={s.row}>
              <Text style={s.name}>{item.customerId?.name || "Customer"}</Text>
              <Text style={s.status}>{item.status}</Text>
            </View>
            <Text style={s.body}>{item.customerId?.email || ""}</Text>
            <Text style={s.body}>
              Dr. {item.doctorId?.name || "Doctor"} ·{" "}
              {item.doctorId?.specialization || ""}
            </Text>
            <Text style={s.body}>
              {formatDate(item.appointmentDate)} ·{" "}
              {item.slotId?.startTime || "—"} · token #{item.tokenNumber}
            </Text>
            {item.status === "confirmed" ? (
              <TouchableOpacity style={s.cancel} onPress={() => cancel(item)}>
                <Text style={s.cancelText}>Cancel booking</Text>
              </TouchableOpacity>
            ) : null}
          </Card>
        ))
      ) : (
        <Card>
          <Text style={s.name}>No bookings match these filters</Text>
        </Card>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  filters: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  search: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 11,
    color: colors.ink,
    fontSize: 13,
  },
  chip: {
    color: colors.muted,
    backgroundColor: "#edf0f0",
    paddingVertical: 7,
    paddingHorizontal: 9,
    borderRadius: 14,
    overflow: "hidden",
    textTransform: "capitalize",
    fontSize: 10,
  },
  chipOn: {
    color: colors.green,
    backgroundColor: colors.pale,
    fontWeight: "700",
  },
  clear: { color: colors.green, fontWeight: "600", fontSize: 11 },
  name: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  status: {
    color: colors.green,
    fontWeight: "700",
    textTransform: "capitalize",
    fontSize: 11,
  },
  body: { color: colors.muted, fontSize: 12 },
  cancel: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#fff2ef",
    borderRadius: 8,
  },
  cancelText: { color: colors.red, fontSize: 11, fontWeight: "700" },
  error: { color: colors.red },
});
