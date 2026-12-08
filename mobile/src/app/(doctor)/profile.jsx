import { useEffect, useState } from "react";
import { Alert } from "react-native";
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

const fields = [
  "name",
  "specialization",
  "contactNumber",
  "clinicName",
  "timeZone",
];
export default function ProfileScreen() {
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    doctorApi
      .profile()
      .then((value) => setProfile(value || {}))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  async function save() {
    setBusy(true);
    setError("");
    try {
      setProfile(await doctorApi.updateProfile(profile));
      Alert.alert("Profile updated", "Your clinic profile is saved.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const update = (key) => (value) =>
    setProfile((old) => ({ ...old, [key]: value }));
  return (
    <Page>
      <Heading
        eyebrow="DOCTOR WORKSPACE"
        title="Profile"
        subtitle="Keep your clinic and patient contact details current."
      />
      {loading ? (
        <Busy />
      ) : (
        <Card>
          {fields.map((key) => (
            <Field
              key={key}
              label={
                key === "timeZone"
                  ? "Clinic timezone (IANA)"
                  : key
                      .replace(/([A-Z])/g, " $1")
                      .replace(/^./, (c) => c.toUpperCase())
              }
              value={String(profile[key] || "")}
              onChangeText={update(key)}
              placeholder={key === "timeZone" ? "Asia/Kolkata" : undefined}
            />
          ))}
          <ErrorText>{error}</ErrorText>
          <Button
            title={busy ? "Saving…" : "Save profile"}
            onPress={save}
            disabled={busy}
          />
        </Card>
      )}
    </Page>
  );
}
