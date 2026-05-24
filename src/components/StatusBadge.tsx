import React from 'react';
import { Text, View } from 'react-native';

interface StatusBadgeProps {
  status: string;
  type?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
  className?: string;
}

export default function StatusBadge({
  status,
  type = 'neutral',
  className = '',
}: StatusBadgeProps) {
  let bgClass = 'bg-slate-100';
  let textClass = 'text-slate-700';

  if (
    type === 'success' ||
    status.toLowerCase() === 'paid' ||
    status.toLowerCase() === 'in stock'
  ) {
    bgClass = 'bg-emerald-50';
    textClass = 'text-emerald-700';
  } else if (
    type === 'warning' || 
    status.toLowerCase() === 'pending' || 
    status.toLowerCase() === 'partially paid' ||
    status.toLowerCase() === 'partial' ||
    status.toLowerCase() === 'due' ||
    status.toLowerCase() === 'low stock'
  ) {
    bgClass = 'bg-amber-50';
    textClass = 'text-amber-700';
  } else if (type === 'error' || status.toLowerCase() === 'unpaid' || status.toLowerCase() === 'credit' || status.toLowerCase() === 'out of stock') {
    bgClass = 'bg-rose-50';
    textClass = 'text-rose-700';
  } else if (type === 'info') {
    bgClass = 'bg-blue-50';
    textClass = 'text-blue-700';
  }

  return (
    <View className={`px-2.5 py-1 rounded-full items-center justify-center self-start ${bgClass} ${className}`}>
      <Text className={`text-xs font-bold uppercase tracking-wider ${textClass}`} style={{ fontSize: 10 }}>
        {status}
      </Text>
    </View>
  );
}
