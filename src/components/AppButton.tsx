import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, View, StyleProp, ViewStyle } from 'react-native';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  className = '',
  style,
}: AppButtonProps) {
  // Determine color styles
  let btnStyle = 'rounded-xl flex-row items-center justify-center ';
  let textStyle = 'font-semibold ';

  if (variant === 'primary') {
    btnStyle += disabled ? 'bg-primary/50' : 'bg-primary';
    textStyle += 'text-white';
  } else if (variant === 'secondary') {
    btnStyle += disabled ? 'bg-slate-200' : 'bg-slate-100';
    textStyle += 'text-slate-700';
  } else if (variant === 'outline') {
    btnStyle += 'border border-slate-200 bg-white';
    textStyle += 'text-slate-700';
  } else if (variant === 'danger') {
    btnStyle += disabled ? 'bg-red-300' : 'bg-red-500';
    textStyle += 'text-white';
  } else if (variant === 'ghost') {
    btnStyle += 'bg-transparent';
    textStyle += 'text-primary';
  }

  // Determine size styles
  if (size === 'sm') {
    btnStyle += ' px-3 py-2';
    textStyle += ' text-xs';
  } else if (size === 'md') {
    btnStyle += ' px-5 py-3.5';
    textStyle += ' text-sm';
  } else if (size === 'lg') {
    btnStyle += ' px-6 py-4.5';
    textStyle += ' text-base';
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      className={`${btnStyle} ${className}`}
      style={[{ minHeight: size === 'lg' ? 56 : size === 'md' ? 48 : 36 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' || variant === 'secondary' ? '#F97316' : '#FFFFFF'} size="small" />
      ) : (
        <View className="flex-row items-center justify-center">
          {icon && <View className="mr-2">{icon}</View>}
          <Text className={textStyle}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
