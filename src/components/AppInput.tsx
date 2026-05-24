import React from 'react';
import { Platform, Text, TextInput, TextInputProps, View } from 'react-native';

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerClassName?: string;
}

export default function AppInput({
  label,
  error,
  leftIcon,
  rightIcon,
  containerClassName = '',
  style,
  ...props
}: AppInputProps) {
  return (
    <View className={`mb-4 ${containerClassName}`}>
      {label && (
        <Text className="text-slate-600 text-xs font-semibold mb-1.5 ml-1">
          {label}
        </Text>
      )}
      <View
        className={`flex-row items-center border rounded-xl bg-white px-3.5 ${
          error ? 'border-red-400 bg-red-50/10' : 'border-slate-200 focus:border-primary'
        }`}
        style={{ minHeight: 48 }}
      >
        {leftIcon && <View className="mr-2">{leftIcon}</View>}
        <TextInput
          className="flex-1 text-slate-800 text-sm py-2 font-normal bg-transparent border-0"
          placeholderTextColor="#94A3B8"
          style={[
            { textAlignVertical: 'center' },
            Platform.OS === 'web'
              ? ({ outlineStyle: 'none', boxShadow: 'none' } as any)
              : null,
            style,
          ]}
          {...props}
        />
        {rightIcon && <View className="ml-2">{rightIcon}</View>}
      </View>
      {error && (
        <Text className="text-red-500 text-xs mt-1 ml-1 font-medium">{error}</Text>
      )}
    </View>
  );
}
