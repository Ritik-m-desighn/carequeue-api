import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Alert, StyleSheet, Text, TouchableOpacity } from "react-native";
import { adminApi } from "../../services/carequeue";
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

const empty = {
  name: "",
  email: "",
  password: "",
  specialization: "",
  contactNumber: "",
  clinicName: "",
  timeZone: "Asia/Kolkata",
};
export default function AdminDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState(empty);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      const rows = await adminApi.doctors();
      setDoctors(rows);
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
  const update = (key) => (value) =>
    setForm((old) => ({ ...old, [key]: value }));
  async function create() {
    setBusy(true);
    setError("");
    try {
      if (editing)
        await adminApi.updateDoctor(editing._id, {
          specialization: form.specialization,
          contactNumber: form.contactNumber,
          clinicName: form.clinicName,
          timeZone: form.timeZone,
        });
      else
        await adminApi.createDoctor({
          ...form,
          email: form.email.trim().toLowerCase(),
        });
      setForm(empty);
      setEditing(null);
      await load();
      Alert.alert(
        editing ? "Doctor updated" : "Doctor added",
        editing
          ? "Clinic details were saved."
          : "The doctor account is ready to sign in.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function toggle(doctor) {
    try {
      await adminApi.setDoctorActive(
        doctor.userId?._id,
        !doctor.userId?.isActive,
      );
      await load();
    } catch (e) {
      Alert.alert("Could not update doctor", e.message);
    }
  }
  async function toggleAvailability(doctor) {
    try {
      await adminApi.updateDoctor(doctor._id, {
        isAvailable: !doctor.isAvailable,
      });
      await load();
    } catch (e) {
      Alert.alert("Could not update availability", e.message);
    }
  }
  const filtered = doctors.filter((doctor) =>
    `${doctor.name} ${doctor.specialization} ${doctor.clinicName} ${doctor.contactNumber} ${doctor.userId?.email || ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <Page>
      <Heading
        eyebrow="ADMIN WORKSPACE"
        title="Doctors"
        subtitle="Create clinic accounts and manage access."
      />
      <Card>
        <Text style={s.title}>
          {editing ? `Edit Dr. ${editing.name}` : "Add a doctor"}
        </Text>
        {(editing
          ? [
              ["specialization", "Specialization"],
              ["contactNumber", "Contact number"],
              ["clinicName", "Clinic name"],
              ["timeZone", "Clinic timezone"],
            ]
          : [
              ["name", "Full name"],
              ["email", "Email"],
              ["password", "Temporary password"],
              ["specialization", "Specialization"],
              ["contactNumber", "Contact number"],
              ["clinicName", "Clinic name"],
              ["timeZone", "Clinic timezone"],
            ]
        ).map(([key, label]) => (
          <Field
            key={key}
            label={label}
            value={form[key]}
            onChangeText={update(key)}
            keyboardType={key === "email" ? "email-address" : "default"}
            secureTextEntry={key === "password"}
          />
        ))}
        <ErrorText>{error}</ErrorText>
        <Button
          title={
            busy
              ? "Saving…"
              : editing
                ? "Save doctor details"
                : "Create doctor account"
          }
          onPress={create}
          disabled={
            busy ||
            (!editing && form.password.length < 8) ||
            Object.entries(form).some(
              ([key, value]) =>
                (!editing && !value.trim()) ||
                (editing &&
                  key !== "name" &&
                  key !== "email" &&
                  key !== "password" &&
                  !value.trim()),
            )
          }
        />
        {editing ? (
          <Button
            title="Cancel edit"
            secondary
            onPress={() => {
              setEditing(null);
              setForm(empty);
              setError("");
            }}
          />
        ) : null}
      </Card>
      <Text style={s.title}>Doctor accounts</Text>
      <Field
        label="Search doctors"
        value={query}
        onChangeText={setQuery}
        placeholder="Name, email, clinic, specialty"
      />
      {loading ? (
        <Busy />
      ) : (
        filtered.map((doctor) => {
          const active = doctor.userId?.isActive;
          return (
            <Card key={doctor._id}>
              <Text style={s.name}>Dr. {doctor.name}</Text>
              <Text style={s.body}>
                {doctor.specialization} · {doctor.clinicName}
              </Text>
              <Text style={s.body}>
                {doctor.userId?.email} · {doctor.timeZone}
              </Text>
              <TouchableOpacity
                style={s.edit}
                onPress={() => {
                  setEditing(doctor);
                  setForm({
                    name: doctor.name,
                    email: doctor.userId?.email || "",
                    password: "",
                    specialization: doctor.specialization,
                    contactNumber: doctor.contactNumber,
                    clinicName: doctor.clinicName,
                    timeZone: doctor.timeZone || "Asia/Kolkata",
                  });
                  setError("");
                }}
              >
                <Text style={s.editText}>Edit clinic details</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.toggle, doctor.isAvailable && s.on]}
                onPress={() => toggleAvailability(doctor)}
              >
                <Text style={[s.toggleText, doctor.isAvailable && s.onText]}>
                  {doctor.isAvailable
                    ? "Accepting bookings · tap to pause"
                    : "Bookings paused · tap to allow"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.toggle, active && s.on]}
                onPress={() => toggle(doctor)}
              >
                <Text style={[s.toggleText, active && s.onText]}>
                  {active
                    ? "Account active · tap to disable"
                    : "Account disabled · tap to enable"}
                </Text>
              </TouchableOpacity>
            </Card>
          );
        })
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  title: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  name: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  body: { color: colors.muted, fontSize: 12 },
  toggle: {
    alignSelf: "flex-start",
    backgroundColor: "#fff2ef",
    padding: 8,
    borderRadius: 8,
  },
  edit: {
    alignSelf: "flex-start",
    backgroundColor: "#f2f5f5",
    padding: 8,
    borderRadius: 8,
  },
  editText: { color: colors.ink, fontSize: 11, fontWeight: "700" },
  on: { backgroundColor: colors.pale },
  toggleText: { color: colors.red, fontSize: 11, fontWeight: "700" },
  onText: { color: colors.green },
});
