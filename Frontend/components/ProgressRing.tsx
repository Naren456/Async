import React from "react";
import { Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

type Props = { done: number; total: number; size?: number };

const STROKE = 9;

export default function ProgressRing({ done, total, size = 104 }: Props) {
  const radius = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = total > 0 ? done / total : 0;
  const complete = total > 0 && done === total;

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="#2A2F3A" strokeWidth={STROKE} fill="none" />
        {done > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={complete ? "#10B981" : "#3B82F6"}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={[circumference, circumference]}
            strokeDashoffset={circumference * (1 - progress)}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            fill="none"
          />
        )}
      </Svg>
      <Text className="text-white text-xl font-bold">{done}/{total}</Text>
      <Text className="text-gray-300 text-xs">done</Text>
    </View>
  );
}
