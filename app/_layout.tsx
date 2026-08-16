import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { TaskProvider } from "../src/presentation/controllers/TaskContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import { requestPermissionsAsync, scheduleDailyMorningReminder } from "../src/infrastructure/notification/NotificationService";

export default function Layout() {
  useEffect(() => {
    const setupNotifications = async () => {
      const hasPermission = await requestPermissionsAsync();
      if (hasPermission) {
        await scheduleDailyMorningReminder();
      }
    };
    setupNotifications();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <TaskProvider>
        <Tabs 
          screenOptions={{ 
            headerShown: false,
            tabBarActiveTintColor: '#007bff',
            tabBarInactiveTintColor: '#94a3b8',
            tabBarStyle: styles.tabBar,
            tabBarLabelStyle: styles.tabBarLabel,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: "Home",
              headerShown: false,
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? "home" : "home-outline"} size={size} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="mScreen"
            options={{
              title: "Lịch tháng",
              headerShown: false,
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? "calendar" : "calendar-outline"} size={size} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="newTask"
            options={{
              title: "Thêm",
              headerShown: false,
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? "add-circle" : "add-circle-outline"} size={size + 2} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="yScreen"
            options={{
              title: "Lịch năm",
              headerShown: false,
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? "calendar-number" : "calendar-number-outline"} size={size} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="thongKeScreen"
            options={{
              title: "Thống kê",
              headerShown: false,
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? "stats-chart" : "stats-chart-outline"} size={size} color={color} />
              ),
            }}
          />

          <Tabs.Screen
            name="editTask"
            options={{
              href: null,
              headerShown: false,
            }}
          />
        </Tabs>
      </TaskProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    height: 62,
    paddingBottom: 8,
    paddingTop: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 8,
  },
  tabBarLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  }
});