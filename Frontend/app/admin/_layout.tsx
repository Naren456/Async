import { Redirect, Stack } from "expo-router";
import React from "react";
import { useSelector } from "react-redux";

export default function AdminAppLayout() {
  const userId = useSelector((state: any) => state.user.id);
  // Opened directly (e.g. a browser refresh): "/" restores the session first
  if (!userId) return <Redirect href="/" />;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="assignments" />
      <Stack.Screen name="subjects" />
      <Stack.Screen name="users" />
      <Stack.Screen name="analytics" />
      <Stack.Screen name="subjectForm" />
      <Stack.Screen name="assignmentForm" /> 
      <Stack.Screen name="uploadNotes" />
    </Stack>
  );
}