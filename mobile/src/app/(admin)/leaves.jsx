import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { Alert, StyleSheet, Text, View } from "react-native";
import { adminApi } from "../../services/carequeue";
import { Button, Busy, Card, Heading, Page } from "../../components/Screen";
import { colors } from "../../theme";
import { formatDate } from "../../utils/date";
import { useRealtime } from "../../context/RealtimeContext";

export default function AdminLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { socket } = useRealtime();
  const load = useCallback(async () => {
    try {
      const rows = await adminApi.leaves();
      setLeaves(rows);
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
    socket.on("leaveRequested", refresh);
    socket.on("leaveStatusUpdated", refresh);
    return () => {
      socket.off("leaveRequested", refresh);
      socket.off("leaveStatusUpdated", refresh);
    };
  }, [socket, load]);
  async function review(leave, status) {
    const verb = status === "approved" ? "Approve" : "Reject";
    Alert.alert(
      `${verb} leave request?`,
      `Dr. ${leave.doctorId?.name || "Doctor"} · ${formatDate(leave.startDate)} to ${formatDate(leave.endDate)}`,
      [
        { text: "Go back", style: "cancel" },
        {
          text: verb,
          onPress: async () => {
            try {
              await adminApi.reviewLeave(leave._id, status);
              await load();
            } catch (e) {
              Alert.alert("Review failed", e.message);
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
        title="Leave requests"
        subtitle="Review requested dates and resolve pending leave."
      />
      {loading ? (
        <Busy />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button title="Try again" onPress={load} />
        </Card>
      ) : leaves.length ? (
        leaves.map((leave) => (
          <Card key={leave._id}>
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>
                  Dr. {leave.doctorId?.name || "Doctor"}
                </Text>
                <Text style={s.muted}>
                  {leave.doctorId?.specialization ||
                    leave.doctorId?.clinicName ||
                    ""}
                </Text>
              </View>
              <Text
                style={[
                  s.status,
                  leave.status === "pending"
                    ? s.pending
                    : leave.status === "approved"
                      ? s.approved
                      : s.rejected,
                ]}
              >
                {leave.status}
              </Text>
            </View>
            <Text style={s.dates}>
              {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
            </Text>
            <Text style={s.muted}>{leave.reason}</Text>
            {leave.status === "pending" ? (
              <View style={s.actions}>
                <Button
                  title="Approve"
                  onPress={() => review(leave, "approved")}
                />
                <Button
                  title="Reject"
                  secondary
                  onPress={() => review(leave, "rejected")}
                />
              </View>
            ) : null}
          </Card>
        ))
      ) : (
        <Card>
          <Text style={s.name}>No leave requests</Text>
        </Card>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  name: { color: colors.ink, fontSize: 14, fontWeight: "700" },
  muted: { color: colors.muted, fontSize: 12 },
  dates: { color: "#52676b", fontWeight: "600", fontSize: 12 },
  status: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 14,
    overflow: "hidden",
    textTransform: "capitalize",
    fontSize: 10,
    fontWeight: "700",
  },
  pending: { color: "#956312", backgroundColor: "#fff6db" },
  approved: { color: colors.green, backgroundColor: colors.pale },
  rejected: { color: colors.red, backgroundColor: "#fff2ef" },
  actions: { gap: 8 },
  error: { color: colors.red },
});
