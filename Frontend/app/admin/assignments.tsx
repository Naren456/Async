import React, { useState, useCallback } from "react";
import {
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Alert } from "../../utils/alert";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
import { ArrowLeft } from "lucide-react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { formatDateTime, groupByDay } from "../../utils/assignments";
import { GetAssignmentsByCohort, DeleteAssignment } from "../../api/apiCall";
import AssignmentCard from "../../components/AssignmentCard";

export type Assignment = {
  id: string;
  title: string;
  subject: string;
  subjectCode: string;
  isoDate: string;
  openingDate: string;
  link: string;
};


const AdminAssignments = () => {
  const router = useRouter();
  const user = useSelector((state: any) => state.user);

  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [cohortFilter, setCohortFilter] = useState("4");

  // Load assignments
  const loadAssignments = useCallback(async () => {
    if (!cohortFilter) return;
    setLoading(true);
    setError("");
    try {
      const data = await GetAssignmentsByCohort(Number(cohortFilter));
      const items = (Object.values(data.grouped || {}) as any[][]).flat();
      setAssignments(items.map((a) => ({
        id: a.id,
        title: a.title,
        subject: a.subject?.name || a.subject?.code || "Subject",
        subjectCode: a.subject?.code || "",
        link: a.link || "",
        isoDate: a.dueDate || "",
        openingDate: a.openingDate || "",
      })));
    } catch (err) {
      console.error("Error loading assignments:", err);
      setError("Failed to load assignments. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [cohortFilter]);

  // Pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAssignments();
    setRefreshing(false);
  }, [loadAssignments]);

  // On focus, so changes made in the form show up
  useFocusEffect(useCallback(() => {
    if (!user?.id) return;
    if (user?.role !== "TEACHER") {
      Alert.alert("Access Denied", "Teacher access required");
      router.replace("/");
      return;
    }
    loadAssignments();
  }, [user?.id, user?.role, loadAssignments, router]));

  // Edit -> Redirect to form page
  const handleEdit = (a: Assignment) => {
    router.push({
      pathname: "/admin/assignmentForm",
      params: {
         id: a.id,
        title: a.title,
        dueDate: a.isoDate,
        openingDate: a.openingDate,
        cohortNo: cohortFilter,
        subjectCode: a.subjectCode,

        link: a.link,
      },
    });
  };

  // Delete
  const handleDelete = async (id: string) => {
    Alert.alert("Confirm Delete", "Are you sure you want to delete this assignment?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            setLoading(true);
            await DeleteAssignment(id);
            Alert.alert("Deleted", "Assignment deleted successfully");
            loadAssignments();
          } catch (e: any) {
            Alert.alert("Error", e?.message || "Failed to delete assignment");
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-[#08090B]">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-4 border-b border-white/10">
        <TouchableOpacity onPress={() => router.back()} className="p-2">
          <ArrowLeft size={24} color="#60A5FA" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-white">Assignments</Text>
        <TouchableOpacity
          onPress={() => router.push("/admin/assignmentForm")}
          className="px-3 py-2 bg-blue-600 rounded-lg"
        >
          <Text className="text-white font-medium">+ New</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1 px-4"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Cohort Filter */}
        <View className="my-4">
          <Text className="text-white text-base font-semibold mb-2">Select Cohort</Text>
          <View className="flex-row items-center justify-between bg-[#101216] rounded-xl p-3 border border-white/10">
            <TextInput
              value={cohortFilter}
              onChangeText={setCohortFilter}
              className="text-white flex-1"
              placeholder="Enter cohort number"
              placeholderTextColor="#6B7280"
            />
            <TouchableOpacity
              onPress={loadAssignments}
              className="ml-3 px-3 py-2 bg-blue-600 rounded-lg"
            >
              <Text className="text-white font-medium">Load</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Assignment List */}
        <View className="mt-4 mb-6">
          {loading ? (
            <View className="flex-1 justify-center items-center py-20">
              <ActivityIndicator size="large" color="#3B82F6" />
              <Text className="text-gray-400 mt-4 text-base">Loading assignments...</Text>
            </View>
          ) : error ? (
            <Text className="text-red-400 text-center">{error}</Text>
          ) : assignments.length === 0 ? (
            <Text className="text-gray-400">No assignments</Text>
          ) : (
            groupByDay(assignments).map(({ key, title, items }) => (
              <View key={key} className="mb-6">
                <Text className="text-lg font-semibold text-blue-300 mb-3">{title}</Text>
                {items.map((assign) => (
                  <AssignmentCard
                    key={assign.id}
                    title={assign.title}
                    subject={assign.subject}
                    dueDate={formatDateTime(assign.isoDate)}
                    link={assign.link}
                    isAdmin={true}
                    onEdit={() => handleEdit(assign)}
                    onDelete={() => handleDelete(assign.id)}
                  />
                ))}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AdminAssignments;
