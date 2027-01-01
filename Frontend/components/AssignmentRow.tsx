import React from "react";
import { Linking, Pressable, Text, View } from "react-native";
import { CheckCircle2, Circle, Clock, ExternalLink } from "lucide-react-native";
import { Assignment, formatTime, isDueSoon, isPast } from "../utils/assignments";
import { getSubjectStyle } from "../utils/subjectStyle";

type Props = { assignment: Assignment; onToggle: () => void };

const STATES = {
  completed: { accent: "#10B981", background: "rgba(16,185,129,0.10)", border: "rgba(16,185,129,0.30)", badge: null },
  soon: { accent: "#F59E0B", background: "rgba(245,158,11,0.14)", border: "rgba(245,158,11,0.50)", badge: "Due Soon" },
  overdue: { accent: "#EF4444", background: "#101216", border: "rgba(239,68,68,0.35)", badge: "Overdue" },
};

export default function AssignmentRow({ assignment, onToggle }: Props) {
  const { title, subject, isoDate, link, Completed } = assignment;
  const state = Completed
    ? STATES.completed
    : isDueSoon(assignment)
      ? STATES.soon
      : isPast(assignment)
        ? STATES.overdue
        : null;
  const accent = state?.accent ?? getSubjectStyle(subject).color;

  return (
    <View
      className="flex-row items-center rounded-2xl border pl-3 pr-2 py-3 mb-3"
      style={{
        backgroundColor: state?.background ?? "#101216",
        borderColor: state?.border ?? "rgba(255,255,255,0.10)",
      }}
    >
      <View className="w-1.5 rounded-full self-stretch mr-4" style={{ backgroundColor: accent }} />

      <View className="flex-1">
        <View className="flex-row items-center">
          <Text className={`flex-shrink text-xs ${Completed ? "text-gray-400" : "text-gray-200"}`} numberOfLines={1}>
            {subject}
          </Text>
          {state?.badge && (
            <View className="ml-2 px-2 py-0.5 rounded-full" style={{ backgroundColor: `${accent}33` }}>
              <Text className="text-xs font-semibold" style={{ color: accent }}>{state.badge}</Text>
            </View>
          )}
        </View>
        <Text
          className={`text-[15px] leading-5 font-semibold mt-0.5 ${Completed ? "text-gray-400 line-through" : "text-white"}`}
          numberOfLines={2}
        >
          {title}
        </Text>
        <View className="flex-row items-center mt-1">
          <Clock size={13} color={state ? accent : "#D1D5DB"} />
          <Text className="text-gray-300 text-xs ml-1.5">{formatTime(isoDate)}</Text>
        </View>
      </View>

      <Pressable
        onPress={onToggle}
        className="w-11 h-11 items-center justify-center active:opacity-60"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: Completed }}
        accessibilityLabel={`Mark ${title} as ${Completed ? "not done" : "done"}`}
      >
        {Completed ? <CheckCircle2 size={25} color="#10B981" /> : <Circle size={25} color="#E5E7EB" strokeWidth={1.6} />}
      </Pressable>
      {/^https?:\/\//i.test(link) && (
        <Pressable
          onPress={() => Linking.openURL(link).catch(() => console.warn("Could not open assignment link"))}
          className="w-10 h-11 items-center justify-center active:opacity-60"
          accessibilityRole="link"
          accessibilityLabel={`Open ${title}`}
        >
          <ExternalLink size={20} color="#D1D5DB" />
        </Pressable>
      )}
    </View>
  );
}
