import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";

export default function DoctorLayout() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== "doctor") return <Redirect href="/" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.green,
        tabBarInactiveTintColor: "#829092",
        tabBarStyle: {
          height: 62,
          paddingTop: 7,
          paddingBottom: 8,
          borderTopColor: colors.line,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>⌂</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: "Visits",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>▣</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="availability"
        options={{
          title: "Slots",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>◷</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="leave"
        options={{
          title: "Leave",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>◌</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>●</Text>
          ),
        }}
      />
    </Tabs>
  );
}
