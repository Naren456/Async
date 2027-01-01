import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import {
  Calendar, ChartNoAxesColumnIncreasing, ChevronRight, Globe, GraduationCap, PartyPopper, User,
} from "lucide-react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import AssignmentRow from "../../components/AssignmentRow";
import ProgressRing from "../../components/ProgressRing";
import { Toast } from "../../components/Toast";
import { TAB_BAR_HEIGHT } from "../../constants/layout";
import useFeedback from "../../hooks/useFeedback";
import { toggleAssignmentCompletion } from "../../api/services/assignmentService";
import {
  Assignment, daysLeftLabel, flattenAssignments, formatDay, formatTime, formatWeekday, getNextDeadline, isUpcoming,
} from "../../utils/assignments";
import { DataManager } from "../../utils/DataManager";
import { scheduleAssignmentNotifications } from "../../utils/notificationScheduler";
import { openErp } from "../../utils/openErp";
import { failSyncProgress, hideSyncProgress, showSyncProgress, updateSyncProgress } from "../../utils/syncProgress";

const StatTile = ({ icon, value, label }: { icon: React.ReactNode; value: string | number; label: string }) => (
  <View className="flex-1 items-center py-3 rounded-2xl bg-[#101216] border border-white/10">
    {icon}
    <Text className="text-white text-2xl font-bold mt-1">{value}</Text>
    <Text className="text-gray-300 text-xs">{label}</Text>
  </View>
);

const UserDashboard = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useSelector((state: any) => state.user);
  const cohortNo = user?.cohortNo;
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { playSuccessSound } = useFeedback();
  const [toast, setToast] = useState({ visible: false, message: "", type: "info" as "success" | "error" | "info" });

  const loadFromCache = useCallback(async () => {
    if (!cohortNo) return false;
    const cached = await DataManager.getAssignments(cohortNo);
    if (!cached) return false;
    setAssignments(flattenAssignments(cached));
    setLoading(false);
    return true;
  }, [cohortNo]);

  const sync = useCallback(async (showProgress: boolean) => {
    if (!cohortNo) {
      setLoading(false);
      return;
    }
    // In-app progress only: the user is looking at the screen, so no phone notifications
    if (showProgress) showSyncProgress("Syncing assignments...", "assignments");
    try {
      const fresh = await DataManager.syncAssignments(cohortNo);
      if (fresh) {
        const list = flattenAssignments(fresh);
        setAssignments(list);
        await scheduleAssignmentNotifications(list);
      }
      if (showProgress) {
        updateSyncProgress(100, "All caught up ✓", "done");
        hideSyncProgress(900);
      }
    } catch (err) {
      console.error("Error loading dashboard:", err);
      if (showProgress) failSyncProgress("Sync failed");
    } finally {
      setLoading(false);
    }
  }, [cohortNo]);

  // Show cached data straight away (including changes made on other screens), then refresh it
  useFocusEffect(
    useCallback(() => {
      loadFromCache().then((hadCache) => sync(!hadCache));
    }, [loadFromCache, sync])
  );

  // Never block the screen on a slow network
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await sync(true);
    setRefreshing(false);
  };

  const handleToggle = async (assignment: Assignment) => {
    const completed = !assignment.Completed;
    const updated = assignments.map((a) => (a.id === assignment.id ? { ...a, Completed: completed } : a));
    setAssignments(updated);
    if (completed) {
      setToast({ visible: true, message: "Assignment Completed! Great job!", type: "success" });
      playSuccessSound();
    }
    try {
      // Update the cache so other screens see the change
      await DataManager.updateAssignmentCompletion(cohortNo, assignment.id, completed);
      await toggleAssignmentCompletion(assignment.id, completed);
      scheduleAssignmentNotifications(updated); // no reminders for finished work
    } catch {
      setAssignments((prev) => prev.map((a) => (a.id === assignment.id ? { ...a, Completed: !completed } : a)));
      await DataManager.updateAssignmentCompletion(cohortNo, assignment.id, !completed);
      setToast({ visible: true, message: "Failed to update status", type: "error" });
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#08090B] items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-400 mt-4">Loading dashboard...</Text>
      </SafeAreaView>
    );
  }

  const upcoming = assignments.filter(isUpcoming);
  const next = getNextDeadline(assignments);
  const nextDate = next[0]?.isoDate;
  const subjectCount = new Set(upcoming.map((a) => a.subject)).size;

  return (
    <SafeAreaView className="flex-1 bg-[#08090B]" edges={["top"]}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3B82F6"]} tintColor="#3B82F6" />
        }
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center mt-5 mb-6">
          <View className="flex-1 pr-4">
            <Text className="text-3xl font-bold text-white" numberOfLines={1}>
              Hello, {user?.name?.split(" ")[0] || "there"}
            </Text>
            {cohortNo && <Text className="text-gray-300 text-base mt-0.5">Cohort {cohortNo}</Text>}
          </View>
          <TouchableOpacity
            onPress={() => router.push("/user/profile")}
            accessibilityLabel="Open profile"
            className="w-12 h-12 rounded-full bg-[#1F2533] items-center justify-center overflow-hidden"
          >
            {user?.profilePic ? (
              <Image source={{ uri: user.profilePic }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
            ) : (
              <User size={24} color="#fff" />
            )}
          </TouchableOpacity>
        </View>

        <LinearGradient colors={["#0D1B36", "#0A0F1C"]} style={styles.hero}>
          {nextDate ? (
            <>
              <View className="flex-1 pr-3">
                <Text className="text-gray-300 text-xs font-semibold tracking-wider">NEXT DEADLINE</Text>
                <Text className="text-white text-3xl font-bold mt-1" numberOfLines={1} adjustsFontSizeToFit>
                  {formatWeekday(nextDate)}, {formatDay(nextDate)}
                </Text>
                <Text className="text-white text-base mt-0.5">{formatTime(nextDate)}</Text>
                <View className="flex-row items-center self-start bg-blue-600 rounded-xl px-3 py-1.5 mt-3">
                  <Calendar size={15} color="#fff" />
                  <Text className="text-white text-sm font-semibold ml-2">{daysLeftLabel(nextDate)}</Text>
                </View>
              </View>
              <View className="w-px self-stretch bg-white/10 mr-4" />
              <ProgressRing done={next.filter((a) => a.Completed).length} total={next.length} />
            </>
          ) : (
            <View className="flex-1 items-center py-3">
              <PartyPopper size={32} color="#3B82F6" />
              <Text className="text-white text-lg font-bold mt-3">No upcoming assignments</Text>
              <Text className="text-gray-400 text-sm mt-1">You are all caught up.</Text>
            </View>
          )}
        </LinearGradient>

        {nextDate && (
          <View className="mt-7">
            <Text className="text-2xl font-bold text-white mb-4">Due on {formatDay(nextDate)}</Text>
            {next.map((a) => (
              <AssignmentRow key={a.id} assignment={a} onToggle={() => handleToggle(a)} />
            ))}
          </View>
        )}

        <View className="flex-row mt-4" style={{ gap: 12 }}>
          <StatTile icon={<GraduationCap size={26} color="#3B82F6" />} value={subjectCount} label="Subjects" />
          <StatTile icon={<Calendar size={26} color="#F472B6" />} value={upcoming.length} label="Deadlines" />
          <StatTile
            icon={<ChartNoAxesColumnIncreasing size={26} color="#10B981" />}
            value={user?.cgr ?? "N/A"}
            label="CGR"
          />
        </View>

        <TouchableOpacity
          onPress={() => openErp().catch(() => setToast({ visible: true, message: "Could not open the ERP", type: "error" }))}
          activeOpacity={0.7}
          className="flex-row items-center rounded-2xl bg-[#101216] border border-white/10 p-4 mt-4"
        >
          <Globe size={24} color="#3B82F6" />
          <View className="flex-1 ml-4">
            <Text className="text-white text-base font-semibold">BITS ERP</Text>
            <Text className="text-gray-400 text-sm">Open the student ERP portal</Text>
          </View>
          <ChevronRight size={20} color="#D1D5DB" />
        </TouchableOpacity>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#2563EB",
    boxShadow: "0 0 22px rgba(37,99,235,0.45)",
  },
});

export default UserDashboard;
