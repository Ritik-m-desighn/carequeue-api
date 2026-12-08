import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { customerApi } from "../../services/carequeue";
import { Button, Busy, Card, Heading, Page } from "../../components/Screen";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";

export default function RescheduleScreen() {
  const { bookingId, doctorId, currentSlotId } = useLocalSearchParams();
  const [slots, setSlots] = useState([]);
  const [slotId, setSlotId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const missingDoctor = !doctorId;
  useEffect(() => {
    let active = true;
    if (!doctorId) return undefined;
    customerApi
      .slots(String(doctorId))
      .then((rows) => {
        if (active) setSlots(rows.filter((slot) => slot._id !== currentSlotId));
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [doctorId, currentSlotId]);
  async function save() {
    if (!slotId) return;
    setBusy(true);
    setError("");
    try {
      await customerApi.reschedule(String(bookingId), slotId);
      Alert.alert(
        "Appointment rescheduled",
        "Your new appointment time is confirmed.",
      );
      router.replace("/(customer)/appointments");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <Heading
        eyebrow="CHANGE YOUR VISIT"
        title="Choose a new time"
        subtitle="Select one of this doctor’s available appointment slots."
      />
      {error || missingDoctor ? (
        <Text style={s.error}>
          {error || "Doctor information is unavailable."}
        </Text>
      ) : null}
      {loading && !missingDoctor ? (
        <Busy label="Loading available times…" />
      ) : slots.length ? (
        slots.map((slot) => (
          <TouchableOpacity key={slot._id} onPress={() => setSlotId(slot._id)}>
            <Card style={[s.slot, slotId === slot._id && s.selected]}>
              <Text style={s.date}>{formatDate(slot.date)}</Text>
              <Text style={s.time}>
                {slot.startTime} – {slot.endTime}
              </Text>
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card>
          <Text style={s.time}>No other upcoming slots are available.</Text>
        </Card>
      )}
      {slotId ? (
        <Button
          title={busy ? "Saving…" : "Confirm new time"}
          onPress={save}
          disabled={busy}
        />
      ) : null}
    </Page>
  );
}
const s = StyleSheet.create({
  slot: { padding: 15, gap: 4 },
  selected: { borderColor: colors.green, backgroundColor: "#f3faf7" },
  date: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  time: { color: colors.muted, fontSize: 13 },
  error: {
    color: colors.red,
    backgroundColor: "#fff2ef",
    padding: 12,
    borderRadius: 9,
  },
});
