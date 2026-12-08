import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { doctorApi } from "../../services/carequeue";
import {
  Button,
  Busy,
  Card,
  ErrorText,
  Heading,
  Page,
} from "../../components/Screen";
import Field from "../../components/Field";
import { colors } from "../../theme";
import { formatDate, getClinicDate } from "../../utils/date";

const blank = { date: "", startTime: "", endTime: "", capacity: "1" };
export default function AvailabilityScreen() {
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeZone, setTimeZone] = useState("Asia/Kolkata");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const rows = await doctorApi.slots();
      const profile = await doctorApi.profile().catch(() => null);
      const clinicTimeZone = profile?.timeZone || "Asia/Kolkata";
      setSlots(rows);
      setTimeZone(clinicTimeZone);
      setForm((current) =>
        current.date
          ? current
          : { ...current, date: getClinicDate(new Date(), clinicTimeZone) },
      );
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
  const field = (name) => (value) =>
    setForm((old) => ({ ...old, [name]: value }));
  async function create() {
    setBusy(true);
    setError("");
    try {
      if (editing)
        await doctorApi.updateSlot(editing._id, {
          startTime: form.startTime,
          endTime: form.endTime,
          capacity: Number(form.capacity),
        });
      else
        await doctorApi.createSlot({
          ...form,
          capacity: Number(form.capacity),
        });
      setForm(blank);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function edit(slot) {
    setEditing(slot);
    setForm({
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      capacity: String(slot.capacity),
    });
    setError("");
  }
  async function toggle(slot) {
    try {
      await doctorApi.updateSlot(slot._id, { isActive: !slot.isActive });
      await load();
    } catch (e) {
      Alert.alert("Could not update slot", e.message);
    }
  }
  return (
    <Page>
      <Heading
        eyebrow="DOCTOR WORKSPACE"
        title="Availability"
        subtitle="Create appointment times and manage the slots patients can book."
      />
      <Card>
        <Text style={s.title}>
          {editing ? "Edit appointment time" : "Add a slot"}
        </Text>
        <Text style={s.hint}>
          Use YYYY-MM-DD for the date and 24-hour HH:MM times.
        </Text>
        {editing ? (
          <Text style={s.slotDate}>{formatDate(editing.date)}</Text>
        ) : (
          <Field
            label="Date"
            value={form.date}
            onChangeText={field("date")}
            placeholder="2026-12-15"
          />
        )}
        <View style={s.row}>
          <View style={s.half}>
            <Field
              label="Starts"
              value={form.startTime}
              onChangeText={field("startTime")}
              placeholder="09:00"
            />
          </View>
          <View style={s.half}>
            <Field
              label="Ends"
              value={form.endTime}
              onChangeText={field("endTime")}
              placeholder="09:30"
            />
          </View>
        </View>
        <Field
          label="Capacity"
          value={form.capacity}
          onChangeText={field("capacity")}
          keyboardType="number-pad"
        />
        <ErrorText>{error}</ErrorText>
        <Button
          title={busy ? "Saving…" : editing ? "Save changes" : "Create slot"}
          onPress={create}
          disabled={
            busy ||
            (!editing &&
              (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) ||
                form.date < getClinicDate(new Date(), timeZone))) ||
            !form.startTime ||
            !form.endTime ||
            !form.capacity
          }
        />
        {editing ? (
          <Button
            title="Stop editing"
            secondary
            onPress={() => {
              setEditing(null);
              setForm({
                ...blank,
                date: getClinicDate(new Date(), timeZone),
              });
              setError("");
            }}
          />
        ) : null}
      </Card>
      <Text style={s.title}>Existing slots</Text>
      {loading ? (
        <Busy />
      ) : slots.length ? (
        slots.map((slot) => (
          <Card key={slot._id}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.slotDate}>{formatDate(slot.date)}</Text>
                <Text style={s.hint}>
                  {slot.startTime}–{slot.endTime} · {slot.bookedCount}/
                  {slot.capacity} booked
                </Text>
              </View>
              <TouchableOpacity onPress={() => edit(slot)} style={s.toggle}>
                <Text style={s.activeText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => toggle(slot)}
                style={[s.toggle, slot.isActive && s.active]}
              >
                <Text style={[s.toggleText, slot.isActive && s.activeText]}>
                  {slot.isActive ? "Open" : "Closed"}
                </Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))
      ) : (
        <Card>
          <Text style={s.hint}>You haven’t created any appointment slots.</Text>
        </Card>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  title: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  hint: { color: colors.muted, fontSize: 11, lineHeight: 17 },
  row: { flexDirection: "row", gap: 10, alignItems: "center" },
  half: { flex: 1 },
  slotDate: {
    color: colors.ink,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 4,
  },
  toggle: {
    backgroundColor: "#edf0f0",
    borderRadius: 18,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  active: { backgroundColor: colors.pale },
  toggleText: { color: colors.muted, fontWeight: "700", fontSize: 10 },
  activeText: { color: colors.green },
});
