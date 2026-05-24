import React from 'react';
import { View, TouchableOpacity, StyleProp, ViewStyle } from 'react-native';

interface AppCardProps {
  onPress?: () => void;
  className?: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function AppCard({
  onPress,
  className = '',
  children,
  style,
}: AppCardProps) {
  const cardStyle = `bg-white border border-slate-100 rounded-2xl p-4 mb-3 ${className}`;

  if (onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.7}
        className={cardStyle}
        style={style}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return (
    <View className={cardStyle} style={style}>
      {children}
    </View>
  );
}
