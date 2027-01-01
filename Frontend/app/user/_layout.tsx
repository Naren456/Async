import React from "react";
import { Redirect, Tabs } from "expo-router";
import {
  Home,
  Calendar,
  FileText,
  User,
} from "lucide-react-native";
import { Platform } from "react-native";
import { useSelector } from "react-redux";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TAB_BAR_HEIGHT } from "../../constants/layout";

const UserAppLayout = () => {
  const insets = useSafeAreaInsets();
  const userId = useSelector((state: any) => state.user.id);
  // Opened directly (e.g. a browser refresh): "/" restores the session first
  if (!userId) return <Redirect href="/" />;
  // Hide bottom navbar on web - web uses top bar from home.web.tsx
  if (Platform.OS === "web") {
    return (
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: "none" },
        }}
      >
        <Tabs.Screen name="home" options={{ title: "Home" }} />
        <Tabs.Screen name="assignment" options={{ title: "Assignments" }} />
        <Tabs.Screen name="notes" options={{ title: "Notes" }} />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />
      </Tabs>
    );
  }
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#4F8CFF",
        tabBarInactiveTintColor: "#D1D5DB",
        tabBarActiveBackgroundColor: "rgba(37,99,235,0.25)",
        tabBarItemStyle: {
          borderRadius: 16,
          marginHorizontal: 6,
          marginVertical: 6,
          overflow: "hidden",
        },
        tabBarStyle: {
          backgroundColor: "#0B0D11",
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          position: "absolute",
          overflow: "hidden",
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
          borderTopWidth: 1,          // thin line on top
          borderTopColor: "#242832",
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <Home size={22} color={color} />,
        }}
      />

      <Tabs.Screen
        name="assignment"
        options={{
          title: "Assignments",
          tabBarIcon: ({ color }) => <Calendar size={22} color={color} />,
        }}
      />

      <Tabs.Screen
        name="notes"
        options={{
          title: "Notes",
          tabBarIcon: ({ color }) => <FileText size={22} color={color} />,
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => <User size={22} color={color} />,
        }}
      />
    </Tabs>
  );
};

export default UserAppLayout;
