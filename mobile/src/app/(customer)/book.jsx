import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { customerApi } from "../../services/carequeue";
import { useRealtime } from "../../context/RealtimeContext";
import {
  Button,
  Busy,
  Card,
  ErrorText,
  Heading,
  Page,
} from "../../components/Screen";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";

export default function BookScreen() {
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [slots, setSlots] = useState([]);
  const [slotId, setSlotId] = useState("");
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const { socket } = useRealtime();
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const loadDoctors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await customerApi.doctors();
      setDoctors(list);
      if (list.length) setDoctorId((old) => old || list[0]._id);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      loadDoctors();
    }, [loadDoctors]),
  );
  useEffect(() => {
    let active = true;
    if (!doctorId) return undefined;
    customerApi
      .slots(doctorId)
      .then((list) => {
        if (active) setSlots(list);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [doctorId]);
  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId);
  const specialties = [
    ...new Set(doctors.map((doctor) => doctor.specialization).filter(Boolean)),
  ].sort();
  const filteredDoctors = doctors.filter(
    (doctor) =>
      `${doctor.name} ${doctor.specialization} ${doctor.clinicName}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (specialty === "all" || doctor.specialization === specialty),
  );
  const groupedSlots = slots.reduce((result, slot) => {
    (result[slot.date] ||= []).push(slot);
    return result;
  }, {});
  useEffect(() => {
    if (!socket || !doctorId) return;
    const refresh = (event) => {
      if (event.doctorId === doctorId)
        customerApi
          .slots(doctorId)
          .then(setSlots)
          .catch(() => {});
    };
    socket.on("slotUpdated", refresh);
    return () => socket.off("slotUpdated", refresh);
  }, [socket, doctorId]);
  async function book() {
    if (!selectedDoctor || !slotId) return;
    setBusy(true);
    setError("");
    try {
      const booking = await customerApi.book(selectedDoctor._id, slotId);
      Alert.alert(
        "Appointment confirmed",
        `Your queue token is #${booking.tokenNumber}.`,
        [
          {
            text: "View appointments",
            onPress: () => router.push("/(customer)/appointments"),
          },
          { text: "Keep browsing" },
        ],
      );
      setSlotId("");
      setSlots((old) => old.filter((slot) => slot._id !== slotId));
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <Heading
        eyebrow="BOOK A VISIT"
        title="Find an appointment"
        subtitle="Choose a doctor and an available time that works for you."
      />
      {error ? <ErrorText>{error}</ErrorText> : null}
      <Text style={s.section}>Available doctors</Text>
      {doctors.length > 0 ? (
        <>
          <TextInput
            style={s.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Search name, clinic, specialty"
            placeholderTextColor="#98a5a5"
          />
          <View style={s.specialties}>
            <TouchableOpacity onPress={() => setSpecialty("all")}>
              <Text style={[s.chip, specialty === "all" && s.chipSelected]}>
                All
              </Text>
            </TouchableOpacity>
            {specialties.map((item) => (
              <TouchableOpacity key={item} onPress={() => setSpecialty(item)}>
                <Text style={[s.chip, specialty === item && s.chipSelected]}>
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      ) : null}
      {loading ? (
        <Busy label="Finding doctors…" />
      ) : filteredDoctors.length ? (
        filteredDoctors.map((doctor) => (
          <TouchableOpacity
            key={doctor._id}
            activeOpacity={0.85}
            onPress={() => {
              if (doctor._id === doctorId) return;
              setSlotsLoading(true);
              setSlotId("");
              setError("");
              setDoctorId(doctor._id);
            }}
          >
            <Card style={[s.doctor, doctor._id === doctorId && s.selected]}>
              <View style={s.avatar}>
                <Text style={s.avatarText}>
                  {(doctor.name || "D").slice(0, 1).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.doctorName}>Dr. {doctor.name}</Text>
                <Text style={s.muted}>{doctor.specialization}</Text>
                <Text style={s.clinic}>{doctor.clinicName}</Text>
              </View>
              <View style={[s.radio, doctor._id === doctorId && s.radioOn]} />
            </Card>
          </TouchableOpacity>
        ))
      ) : (
        <Card>
          <Text style={s.muted}>
            {doctors.length
              ? "No doctors match those filters."
              : "No doctors are accepting appointments right now."}
          </Text>
        </Card>
      )}
      {selectedDoctor ? (
        <>
          <Text style={s.section}>
            Available times with Dr. {selectedDoctor.name}
          </Text>
          {slotsLoading ? (
            <Busy label="Loading times…" />
          ) : Object.keys(groupedSlots).length ? (
            Object.entries(groupedSlots).map(([date, daySlots]) => (
              <View key={date} style={s.day}>
                <Text style={s.slotDate}>{formatDate(date)}</Text>
                {daySlots.map((slot) => (
                  <TouchableOpacity
                    key={slot._id}
                    activeOpacity={0.85}
                    onPress={() => setSlotId(slot._id)}
                  >
                    <View
                      style={[s.slot, slotId === slot._id && s.slotSelected]}
                    >
                      <View>
                        <Text style={s.slotTime}>
                          {slot.startTime} – {slot.endTime}
                        </Text>
                        <Text style={s.muted}>
                          {Math.max(0, slot.capacity - slot.bookedCount)} places
                          remaining
                        </Text>
                      </View>
                      <View
                        style={[s.radio, slotId === slot._id && s.radioOn]}
                      />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ))
          ) : (
            <Card>
              <Text style={s.muted}>
                No upcoming slots are available for this doctor.
              </Text>
            </Card>
          )}
        </>
      ) : null}
      {slotId ? (
        <Button
          title={busy ? "Booking…" : "Confirm appointment"}
          onPress={book}
          disabled={busy}
        />
      ) : null}
    </Page>
  );
}

const s = StyleSheet.create({
  section: { color: colors.ink, fontSize: 15, fontWeight: "700", marginTop: 3 },
  search: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    padding: 12,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  specialties: { flexDirection: "row", gap: 7, flexWrap: "wrap" },
  chip: {
    borderRadius: 16,
    paddingVertical: 7,
    paddingHorizontal: 10,
    overflow: "hidden",
    backgroundColor: "#edf0f0",
    color: colors.muted,
    fontSize: 10,
    fontWeight: "600",
  },
  chipSelected: { color: colors.green, backgroundColor: colors.pale },
  doctor: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  selected: { borderColor: "#67aa9d", backgroundColor: "#fbfefc" },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.pale,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { color: colors.green, fontSize: 18, fontWeight: "700" },
  doctorName: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 3,
  },
  muted: { color: colors.muted, fontSize: 12 },
  clinic: { color: "#829092", fontSize: 11, marginTop: 4 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#bdc9c8",
  },
  radioOn: { borderColor: colors.green, borderWidth: 5 },
  day: { gap: 7 },
  slot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    backgroundColor: colors.white,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 12,
  },
  slotSelected: { borderColor: colors.green, backgroundColor: "#f3faf7" },
  slotDate: {
    fontWeight: "700",
    color: colors.ink,
    fontSize: 13,
    marginBottom: 4,
  },
  slotTime: {
    color: colors.ink,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 4,
  },
});
