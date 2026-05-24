import React from 'react';
import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface DueBadgeProps {
  due: number;
  creditLimit?: number;
  showIcon?: boolean;
}

export default function DueBadge({
  due,
  creditLimit = 0,
  showIcon = true,
}: DueBadgeProps) {
  const hasNoDues = due <= 0;
  const isCloseToLimit = creditLimit > 0 && due >= creditLimit * 0.85;

  let bgClass = 'bg-emerald-50 border-emerald-100';
  let textClass = 'text-emerald-700';
  let iconColor = '#059669'; // Emerald 600
  let label = 'No Outstanding Due';
  let iconName: keyof typeof MaterialCommunityIcons.glyphMap = 'check-decagram';

  if (!hasNoDues) {
    if (isCloseToLimit) {
      bgClass = 'bg-rose-50 border-rose-100 animate-pulse';
      textClass = 'text-rose-700';
      iconColor = '#DC2626'; // Rose 600
      label = `Over Limit Dues: ₹${due.toLocaleString('en-IN')}`;
      iconName = 'alert-octagon';
    } else {
      bgClass = 'bg-amber-50 border-amber-100';
      textClass = 'text-amber-700';
      iconColor = '#D97706'; // Amber 600
      label = `Dues: ₹${due.toLocaleString('en-IN')}`;
      iconName = 'cash-multiple';
    }
  }

  return (
    <View className={`flex-row items-center px-2.5 py-1 rounded-lg border ${bgClass}`}>
      {showIcon && (
        <MaterialCommunityIcons name={iconName} size={14} color={iconColor} className="mr-1" />
      )}
      <Text className={`text-[10px] font-extrabold uppercase tracking-wide ml-0.5 ${textClass}`}>
        {label}
      </Text>
    </View>
  );
}
