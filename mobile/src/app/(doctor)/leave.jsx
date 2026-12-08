import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Alert, StyleSheet, Text, View } from "react-native";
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
import { formatDate } from "../../utils/date";

export default function LeaveScreen() {
  const [leaves, setLeaves] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setLeaves(await doctorApi.leaves());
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
  async function submit() {
    setBusy(true);
    setError("");
    try {
      await doctorApi.requestLeave({ startDate, endDate, reason });
      setStartDate("");
      setEndDate("");
      setReason("");
      await load();
      Alert.alert(
        "Request submitted",
        "The clinic administrator will review your leave request.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <Heading
        eyebrow="DOCTOR WORKSPACE"
        title="Leave requests"
        subtitle="Request time away and check whether it has been approved."
      />
      <Card>
        <Text style={s.title}>Request leave</Text>
        <Field
          label="Start date"
          value={startDate}
          onChangeText={setStartDate}
          placeholder="2026-12-15"
        />
        <Field
          label="End date"
          value={endDate}
          onChangeText={setEndDate}
          placeholder="2026-12-16"
        />
        <Field
          label="Reason"
          value={reason}
          onChangeText={setReason}
          placeholder="Add a short reason"
          multiline
        />
        <ErrorText>{error}</ErrorText>
        <Button
          title={busy ? "Submitting…" : "Submit request"}
          onPress={submit}
          disabled={busy || !startDate || !endDate || !reason.trim()}
        />
      </Card>
      <Text style={s.title}>Request history</Text>
      {loading ? (
        <Busy />
      ) : leaves.length ? (
        leaves.map((leave) => (
          <Card key={leave._id}>
            <View style={s.row}>
              <Text style={s.period}>
                {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
              </Text>
              <Text
                style={[
                  s.status,
                  leave.status === "approved"
                    ? s.approved
                    : leave.status === "rejected"
                      ? s.rejected
                      : null,
                ]}
              >
                {leave.status}
              </Text>
            </View>
            <Text style={s.reason}>{leave.reason}</Text>
          </Card>
        ))
      ) : (
        <Card>
          <Text style={s.reason}>No leave requests yet.</Text>
        </Card>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  title: { color: colors.ink, fontSize: 15, fontWeight: "700" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  period: { color: colors.ink, fontWeight: "700", fontSize: 12 },
  status: {
    color: colors.muted,
    backgroundColor: "#edf0f0",
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 14,
    overflow: "hidden",
    fontSize: 10,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  approved: { color: colors.green, backgroundColor: colors.pale },
  rejected: { color: colors.red, backgroundColor: "#fff2ef" },
  reason: { color: colors.muted, fontSize: 12 },
  error: { color: colors.red },
});
