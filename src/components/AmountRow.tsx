import React from 'react';
import { Text, View } from 'react-native';

interface AmountRowProps {
  label: string;
  value: string;
  emphasize?: boolean;
}

export default function AmountRow({ label, value, emphasize }: AmountRowProps) {
  return (
    <View className="flex-row items-center justify-between py-1">
      <Text className="text-slate-500 text-[11px] font-semibold">{label}</Text>
      <Text
        className={`text-slate-800 text-sm ${
          emphasize ? 'font-bold' : 'font-semibold'
        }`}
      >
        {value}
      </Text>
    </View>
  );
}
