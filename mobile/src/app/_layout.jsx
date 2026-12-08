import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../context/AuthContext";
import { RealtimeProvider } from "../context/RealtimeContext";
import { NotificationProvider } from "../context/NotificationContext";
import { colors } from "../theme";
import RealtimeNotificationToast from "../components/RealtimeNotificationToast";

export default function RootLayout() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <NotificationProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.canvas },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(customer)" />
            <Stack.Screen
              name="reschedule/[bookingId]"
              options={{
                presentation: "modal",
                headerShown: true,
                title: "Reschedule appointment",
                headerTintColor: colors.green,
                headerStyle: { backgroundColor: colors.white },
              }}
            />
          </Stack>
          <RealtimeNotificationToast />
        </NotificationProvider>
      </RealtimeProvider>
    </AuthProvider>
  );
}
