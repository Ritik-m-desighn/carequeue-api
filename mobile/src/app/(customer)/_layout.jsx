import { Redirect, Tabs } from "expo-router";
import { Text } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";

const tabIcon = (glyph, focused) => (
  <Text
    style={{
      color: focused ? colors.green : "#839293",
      fontSize: 18,
      fontWeight: "700",
    }}
  >
    {glyph}
  </Text>
);

export default function CustomerLayout() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Redirect href="/(auth)/login" />;
  if (user.role !== "customer") return <Redirect href="/" />;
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
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused }) => tabIcon("⌂", focused),
        }}
      />
      <Tabs.Screen
        name="book"
        options={{
          title: "Book",
          tabBarIcon: ({ focused }) => tabIcon("+", focused),
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: "Appointments",
          tabBarIcon: ({ focused }) => tabIcon("▣", focused),
        }}
      />
    </Tabs>
  );
}
