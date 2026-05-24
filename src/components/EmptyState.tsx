import React from 'react';
import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppButton from './AppButton';

interface EmptyStateProps {
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  description: string;
  actionTitle?: string;
  onActionPress?: () => void;
  className?: string;
}

export default function EmptyState({
  icon = 'package-variant',
  title,
  description,
  actionTitle,
  onActionPress,
  className = '',
}: EmptyStateProps) {
  return (
    <View className={`flex-1 items-center justify-center p-8 my-8 rounded-2xl bg-white border border-slate-100 shadow-sm ${className}`}>
      <View className="w-20 h-20 rounded-full bg-orange-50/40 border border-orange-100/60 items-center justify-center mb-5">
        <MaterialCommunityIcons name={icon} size={38} color="#F97316" />
      </View>
      <Text className="text-slate-800 text-sm font-black text-center mb-1.5 uppercase tracking-wide">
        {title}
      </Text>
      <Text className="text-slate-400 text-[10px] text-center leading-relaxed max-w-[260px] mb-5 font-semibold">
        {description}
      </Text>
      {actionTitle && onActionPress && (
        <AppButton
          title={actionTitle}
          onPress={onActionPress}
          variant="outline"
          size="sm"
        />
      )}
    </View>
  );
}
