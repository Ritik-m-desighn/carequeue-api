import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

export default function Index() {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f6f8fc",
        }}
      >
        <ActivityIndicator color={colors.green} size="large" />
      </View>
    );
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role === "doctor") return <Redirect href="/(doctor)" />;
  if (user.role === "admin") return <Redirect href="/(admin)" />;
  return <Redirect href="/(customer)" />;
}
