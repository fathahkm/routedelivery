import React from 'react';
import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface LowStockIndicatorProps {
  stock: number;
  threshold: number;
}

export default function LowStockIndicator({ stock, threshold }: LowStockIndicatorProps) {
  if (stock > threshold) return null;

  return (
    <View className="flex-row items-center bg-rose-50 border border-rose-100 rounded-lg px-2.5 py-1.5 mt-2 self-start">
      <MaterialCommunityIcons name="alert-decagram" size={14} color="#EF4444" />
      <Text className="text-rose-600 text-[10px] font-bold ml-1.5">
        Stock ({stock}) is below the threshold of {threshold}! Reorder recommended.
      </Text>
    </View>
  );
}
