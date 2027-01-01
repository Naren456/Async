import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, SectionList, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { useSelector } from "react-redux";
import AssignmentRow from "../../components/AssignmentRow";
import SearchInput from "../../components/SearchInput";
import { Toast } from "../../components/Toast";
import { TAB_BAR_HEIGHT } from "../../constants/layout";
import useFeedback from "../../hooks/useFeedback";
import { toggleAssignmentCompletion } from "../../api/services/assignmentService";
import { Assignment, flattenAssignments, groupByDay, isPast, isUpcoming } from "../../utils/assignments";
import { DataManager } from "../../utils/DataManager";
import { scheduleAssignmentNotifications } from "../../utils/notificationScheduler";

const FILTERS = {
  All: () => true,
  Upcoming: isUpcoming,
  Due: (a: Assignment) => isPast(a) && !a.Completed,
  Completed: (a: Assignment) => a.Completed,
};
type FilterType = keyof typeof FILTERS;

const AssignmentsScreen = () => {
  const insets = useSafeAreaInsets();
  const cohortNo = useSelector((state: any) => state.user?.cohortNo);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("Upcoming");
  const [search, setSearch] = useState("");
  const { playSuccessSound } = useFeedback();
  const [toast, setToast] = useState({ visible: false, message: "", type: "info" as "success" | "error" | "info" });

  const loadFromCache = useCallback(async () => {
    if (!cohortNo) return;
    const cached = await DataManager.getAssignments(cohortNo);
    if (cached) {
      setAssignments(flattenAssignments(cached));
      setLoading(false);
    }
  }, [cohortNo]);

  const sync = useCallback(async () => {
    if (!cohortNo) {
      setError("Choose your cohort in your profile to see assignments.");
      setLoading(false);
      return;
    }
    try {
      const fresh = await DataManager.syncAssignments(cohortNo);
      if (fresh) setAssignments(flattenAssignments(fresh));
      setError(null);
    } catch {
      setError("Failed to load assignments. Pull down to try again.");
    } finally {
      setLoading(false);
    }
  }, [cohortNo]);

  useEffect(() => {
    sync();
  }, [sync]);

  // Pick up changes made on other screens
  useFocusEffect(
    useCallback(() => {
      loadFromCache();
    }, [loadFromCache])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await sync();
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
      await DataManager.updateAssignmentCompletion(cohortNo, assignment.id, completed);
      await toggleAssignmentCompletion(assignment.id, completed);
      scheduleAssignmentNotifications(updated); // no reminders for finished work
    } catch {
      setAssignments((prev) => prev.map((a) => (a.id === assignment.id ? { ...a, Completed: !completed } : a)));
      await DataManager.updateAssignmentCompletion(cohortNo, assignment.id, !completed);
      setToast({ visible: true, message: "Failed to update status", type: "error" });
    }
  };

  const sections = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visible = assignments.filter(
      (a) => FILTERS[filter](a) && (!query || `${a.title} ${a.subject}`.toLowerCase().includes(query))
    );
    return groupByDay(visible).map((s) => ({ key: s.key, title: s.title, data: s.items }));
  }, [assignments, filter, search]);

  const emptyMessage = search.trim()
    ? `Nothing matches "${search.trim()}"`
    : error && assignments.length === 0
      ? error
      : "No assignments found for this filter.";

  return (
    <SafeAreaView className="flex-1 bg-[#08090B]" edges={["top"]}>
      <View className="px-4">
        <Text className="text-3xl font-bold text-white mt-5 mb-5">Assignments</Text>
        <SearchInput value={search} onChangeText={setSearch} placeholder="Search assignments..." />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 16, gap: 10 }}
      >
        {(Object.keys(FILTERS) as FilterType[]).map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === f }}
            className={`px-4 h-10 justify-center rounded-full border ${
              filter === f ? "bg-blue-600 border-blue-500" : "bg-[#101216] border-white/15"
            }`}
          >
            <Text className="text-white text-sm font-semibold">{f}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator className="mt-20" size="large" color="#3B82F6" />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: TAB_BAR_HEIGHT + insets.bottom + 24 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3B82F6"]} tintColor="#3B82F6" />
          }
          renderSectionHeader={({ section }) => (
            <Text className="text-xl font-bold text-white mt-2 mb-3">{section.title}</Text>
          )}
          renderItem={({ item }) => <AssignmentRow assignment={item} onToggle={() => handleToggle(item)} />}
          ListEmptyComponent={<Text className="text-gray-400 text-center mt-10">{emptyMessage}</Text>}
        />
      )}

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={() => setToast((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
};

export default AssignmentsScreen;
