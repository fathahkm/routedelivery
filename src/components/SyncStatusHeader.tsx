import React from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSyncStore } from '../store/syncStore';
import { useRouter } from 'expo-router';

export default function SyncStatusHeader() {
  const { isConnected, isSyncing, pendingCount, syncQueue } = useSyncStore();
  const router = useRouter();

  // Find if there are any validation failures
  const failedCount = syncQueue.filter((item) => item.status === 'failed').length;

  return (
    <View className="bg-white border-b border-slate-100 px-4 py-2 flex-row justify-between items-center">
      {/* Connectivity Indicator */}
      <View className="flex-row items-center">
        <View className={`w-2 h-2 rounded-full mr-2 ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
        <Text className="text-slate-800 text-[10px] font-black uppercase tracking-wider">
          {isConnected ? 'Handheld Terminal Online' : 'Terminal Offline Mode'}
        </Text>
      </View>

      {/* Sync Queue Summary Stats */}
      <TouchableOpacity
        onPress={() => router.push('/settings')}
        activeOpacity={0.7}
        className="flex-row items-center gap-x-2"
      >
        {isSyncing && (
          <View className="flex-row items-center bg-blue-50 px-2 py-0.5 rounded-md">
            <ActivityIndicator size="small" color="#3B82F6" className="mr-1 scale-75" />
            <Text className="text-blue-700 text-[9px] font-bold uppercase">Syncing...</Text>
          </View>
        )}

        {pendingCount > 0 && !isSyncing && (
          <View className="bg-orange-50 px-2 py-0.5 rounded-md flex-row items-center border border-orange-100">
            <MaterialCommunityIcons name="cloud-upload" size={10} color="#F97316" className="mr-1" />
            <Text className="text-orange-700 text-[9px] font-bold uppercase">
              {pendingCount} Pending
            </Text>
          </View>
        )}

        {failedCount > 0 && (
          <View className="bg-rose-50 px-2 py-0.5 rounded-md flex-row items-center border border-rose-100">
            <MaterialCommunityIcons name="alert-circle" size={10} color="#EF4444" className="mr-1" />
            <Text className="text-rose-700 text-[9px] font-bold uppercase">
              {failedCount} Blocked
            </Text>
          </View>
        )}

        {pendingCount === 0 && failedCount === 0 && !isSyncing && (
          <View className="bg-emerald-50 px-2 py-0.5 rounded-md flex-row items-center border border-emerald-100">
            <MaterialCommunityIcons name="cloud-check" size={10} color="#10B981" className="mr-1" />
            <Text className="text-emerald-700 text-[9px] font-bold uppercase">Synced</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}
