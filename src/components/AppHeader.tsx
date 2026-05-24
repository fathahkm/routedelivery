import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightAction?: React.ReactNode;
  className?: string;
}

export default function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  rightAction,
  className = '',
}: AppHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else {
      router.back();
    }
  };

  return (
    <View
      className={`bg-white border-b border-slate-100 px-4 pb-3 ${className}`}
      style={{ paddingTop: Math.max(12, insets.top) }}
    >
      <View className="flex-row items-center justify-between h-12">
        <View className="flex-row items-center flex-1 mr-3">
          {showBack && (
            <TouchableOpacity
              onPress={handleBack}
              className="mr-3 p-1.5 rounded-full bg-slate-50 border border-slate-100"
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="arrow-left" size={20} color="#334155" />
            </TouchableOpacity>
          )}
          <View className="flex-1">
            <Text className="text-slate-800 text-lg font-bold leading-tight" numberOfLines={1}>
              {title}
            </Text>
            {subtitle && (
              <Text className="text-slate-500 text-xs font-medium" numberOfLines={1}>
                {subtitle}
              </Text>
            )}
          </View>
        </View>

        {rightAction && (
          <View className="flex-row items-center justify-end">{rightAction}</View>
        )}
      </View>
    </View>
  );
}
