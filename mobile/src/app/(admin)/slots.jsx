import { useCallback, useEffect, useMemo, useState } from "react";
import { useFocusEffect } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { adminApi } from "../../services/carequeue";
import { Button, Busy, Card, Heading, Page } from "../../components/Screen";
import Field from "../../components/Field";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";
import { useRealtime } from "../../context/RealtimeContext";

export default function AdminSlots() {
  const [slots, setSlots] = useState([]);
  const [doctor, setDoctor] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { socket } = useRealtime();
  const load = useCallback(async () => {
    try {
      const rows = await adminApi.slots();
      setSlots(rows);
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
    socket.on("slotUpdated", refresh);
    return () => socket.off("slotUpdated", refresh);
  }, [socket, load]);
  const doctors = useMemo(
    () => [
      ...new Map(
        slots
          .filter((slot) => slot.doctorId?._id)
          .map((slot) => [slot.doctorId._id, slot.doctorId]),
      ).values(),
    ],
    [slots],
  );
  const filtered = slots.filter(
    (slot) =>
      (!doctor || slot.doctorId?._id === doctor) &&
      (!date || slot.date === date),
  );
  return (
    <Page>
      <Heading
        eyebrow="ADMIN WORKSPACE"
        title="Appointment slots"
        subtitle="View clinic schedules and booking capacity. Doctors manage their own availability."
      />
      <Card>
        {doctors.length ? (
          <View style={s.doctorSelect}>
            <Text style={s.label}>Filter by doctor (tap a name)</Text>
            <Text style={s.filter} onPress={() => setDoctor("")}>
              All doctors
            </Text>
            {doctors.map((item) => (
              <Text
                key={item._id}
                style={[s.filter, doctor === item._id && s.selected]}
                onPress={() => setDoctor(doctor === item._id ? "" : item._id)}
              >
                {item.name}
              </Text>
            ))}
          </View>
        ) : null}
        <Field
          label="Filter by date"
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
        />
        <Button title="Refresh slots" secondary onPress={load} />
      </Card>
      {loading ? (
        <Busy />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
        </Card>
      ) : filtered.length ? (
        filtered.map((slot) => (
          <Card key={slot._id}>
            <Text style={s.name}>Dr. {slot.doctorId?.name || "Doctor"}</Text>
            <Text style={s.muted}>
              {slot.doctorId?.specialization || ""} ·{" "}
              {slot.doctorId?.clinicName || ""}
            </Text>
            <Text style={s.details}>
              {formatDate(slot.date)} · {slot.startTime}–{slot.endTime}
            </Text>
            <View style={s.row}>
              <Text style={s.muted}>
                {slot.bookedCount} / {slot.capacity} booked
              </Text>
              <Text style={[s.badge, slot.isActive ? s.active : s.inactive]}>
                {slot.isActive ? "Enabled" : "Disabled"}
              </Text>
            </View>
          </Card>
        ))
      ) : (
        <Card>
          <Text style={s.name}>
            {slots.length
              ? "No slots match these filters"
              : "No appointment slots yet"}
          </Text>
        </Card>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  doctorSelect: { gap: 8 },
  label: { color: colors.muted, fontSize: 11 },
  filter: {
    color: colors.ink,
    backgroundColor: "#f6f8fc",
    overflow: "hidden",
    borderRadius: 8,
    padding: 8,
    fontSize: 12,
  },
  selected: {
    color: colors.green,
    backgroundColor: colors.pale,
    fontWeight: "700",
  },
  name: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  muted: { color: colors.muted, fontSize: 11 },
  details: { color: "#52676b", fontSize: 12 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badge: {
    borderRadius: 15,
    paddingVertical: 5,
    paddingHorizontal: 8,
    overflow: "hidden",
    fontSize: 10,
    fontWeight: "700",
  },
  active: { color: colors.green, backgroundColor: colors.pale },
  inactive: { color: colors.muted, backgroundColor: "#edf0f0" },
  error: { color: colors.red },
});
