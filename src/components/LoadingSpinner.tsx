import React from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

interface LoadingSpinnerProps {
  message?: string;
  fullscreen?: boolean;
}

export default function LoadingSpinner({
  message = 'Bootstrapping POS System...',
  fullscreen = true,
}: LoadingSpinnerProps) {
  if (!fullscreen) {
    return (
      <View className="items-center justify-center p-6">
        <ActivityIndicator size="small" color="#F97316" />
        {message && (
          <Text className="text-slate-400 text-[10px] font-bold mt-2 tracking-widest uppercase">
            {message}
          </Text>
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white items-center justify-between py-12 px-6">
      {/* Spacer to push content down */}
      <View className="h-10" />

      {/* Branded Splash Logo Container */}
      <View className="items-center">
        <View className="w-24 h-24 rounded-3xl bg-orange-50 border border-orange-100 items-center justify-center mb-6 shadow-sm shadow-orange-100">
          <MaterialCommunityIcons name="truck-delivery" size={48} color="#F97316" />
        </View>
        
        <Text className="text-slate-800 text-lg font-black tracking-[3px] uppercase text-center">
          Speedy Delivery
        </Text>
        <Text className="text-orange-500 text-[9px] font-black tracking-[4px] uppercase text-center mt-1.5">
          POS & Inventory Suite
        </Text>
      </View>

      {/* Spinner & Startup State Messages */}
      <View className="items-center w-full max-w-[280px]">
        <ActivityIndicator size="large" color="#F97316" className="scale-90" />
        
        <Text className="text-slate-400 text-[9px] font-black mt-4 uppercase tracking-[2px] text-center">
          {message}
        </Text>

        {/* Soft, beautiful progress indicator line */}
        <View className="w-full h-1 bg-slate-100 rounded-full mt-5 overflow-hidden">
          <View className="h-full bg-orange-500 w-2/3 rounded-full animate-pulse" />
        </View>
      </View>

      {/* Terminal Version Footer */}
      <View className="items-center">
        <Text className="text-slate-300 text-[8px] font-black uppercase tracking-[2px]">
          Handheld Terminal v2.1.0
        </Text>
        <Text className="text-slate-300 text-[8px] font-medium uppercase tracking-[1px] mt-0.5">
          Secure SQLite Offline Mode
        </Text>
      </View>
    </View>
  );
}
