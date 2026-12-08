import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";

export default function AdminLayout() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== "admin") return <Redirect href="/" />;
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
        name="doctors"
        options={{
          title: "Doctors",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>✚</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Bookings",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>▣</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="slots"
        options={{
          title: "Slots",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>◷</Text>
          ),
        }}
      />
      <Tabs.Screen
        name="leaves"
        options={{
          title: "Leave",
          tabBarIcon: ({ focused }) => (
            <Text style={{ color: focused ? colors.green : "#829092" }}>◌</Text>
          ),
        }}
      />
    </Tabs>
  );
}
