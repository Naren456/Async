import React from "react";
import { TextInput, View } from "react-native";
import { Search } from "lucide-react-native";

type Props = { value: string; onChangeText: (text: string) => void; placeholder: string };

export default function SearchInput({ value, onChangeText, placeholder }: Props) {
  return (
    <View className="flex-row items-center h-12 px-4 rounded-2xl bg-[#101216] border border-white/10">
      <Search size={20} color="#D1D5DB" />
      <TextInput
        className="flex-1 ml-3 text-white"
        style={{ fontSize: 15, paddingVertical: 0 }}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        autoCorrect={false}
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
    </View>
  );
}
