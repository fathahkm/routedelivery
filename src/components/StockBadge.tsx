import React from 'react';
import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface StockBadgeProps {
  stock: number;
  minStock: number;
  unit?: string;
  showIcon?: boolean;
}

export default function StockBadge({
  stock,
  minStock,
  unit = 'Pcs',
  showIcon = true,
}: StockBadgeProps) {
  const isOutOfStock = stock <= 0;
  const isLowStock = stock > 0 && stock <= minStock;

  let bgClass = 'bg-emerald-50 border-emerald-100';
  let textClass = 'text-emerald-700';
  let iconColor = '#059669'; // Emerald 600
  let label = `In Stock: ${stock} ${unit}`;
  let iconName: keyof typeof MaterialCommunityIcons.glyphMap = 'cube-outline';

  if (isOutOfStock) {
    bgClass = 'bg-rose-50 border-rose-100';
    textClass = 'text-rose-700';
    iconColor = '#DC2626'; // Rose 600
    label = 'Out of Stock';
    iconName = 'cube-off-outline';
  } else if (isLowStock) {
    bgClass = 'bg-amber-50 border-amber-100';
    textClass = 'text-amber-700';
    iconColor = '#D97706'; // Amber 600
    label = `Low Stock: ${stock} ${unit}`;
    iconName = 'alert-box-outline';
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
