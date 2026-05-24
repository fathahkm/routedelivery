import React from 'react';
import { View, TextInput, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onClear?: () => void;
  className?: string;
}

export default function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search...',
  onClear,
  className = '',
}: SearchBarProps) {
  const handleClear = () => {
    onChangeText('');
    if (onClear) onClear();
  };

  return (
    <View
      className={`flex-row items-center border border-slate-200 bg-white rounded-xl px-3.5 ${className}`}
      style={{ height: 48 }}
    >
      <MaterialCommunityIcons name="magnify" size={22} color="#64748B" className="mr-2" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        className="flex-1 text-slate-800 text-sm h-full font-medium"
        style={{ paddingVertical: 8 }}
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={handleClear}
          className="p-1 rounded-full bg-slate-100"
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="close" size={16} color="#475569" />
        </TouchableOpacity>
      )}
    </View>
  );
}
