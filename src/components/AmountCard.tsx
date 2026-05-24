import React from 'react';
import { Text, View } from 'react-native';

interface AmountCardProps {
  label: string;
  value: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}

export default function AmountCard({ label, value, tone = 'neutral' }: AmountCardProps) {
  const toneMap = {
    neutral: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-50 text-emerald-700',
    warning: 'bg-amber-50 text-amber-700',
    danger: 'bg-rose-50 text-rose-700',
  } as const;

  const toneClasses = toneMap[tone];

  return (
    <View className="flex-1 bg-white border border-slate-100 rounded-2xl p-3">
      <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-wider">
        {label}
      </Text>
      <View className={`self-start mt-2 px-2.5 py-1 rounded-full ${toneClasses}`}>
        <Text className="text-xs font-extrabold">{value}</Text>
      </View>
    </View>
  );
}
