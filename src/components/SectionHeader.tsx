import React from 'react';
import { Text, View } from 'react-native';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
}

export default function SectionHeader({ title, subtitle }: SectionHeaderProps) {
  return (
    <View className="mb-2">
      <Text className="text-slate-700 text-xs font-extrabold tracking-wider uppercase">
        {title}
      </Text>
      {subtitle ? (
        <Text className="text-slate-400 text-[10px] font-semibold mt-1">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}
