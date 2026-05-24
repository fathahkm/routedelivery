import React from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { productApi } from '../../services/api/productApi';
import AppHeader from '../../components/AppHeader';
import StockMovementItem from '../../components/StockMovementItem';

export default function StockMovementsTimelineScreen() {
  // Fetch global stock movements using TanStack Query
  const { data: movements = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['global-stock-movements'],
    queryFn: () => productApi.listMovements(50),
  });

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Stock Audit Ledger" subtitle="Trace stock additions & reductions" showBack={true} />

      <View className="flex-1 p-4 pb-0">
        {isLoading && !isRefetching ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#F97316" />
            <Text className="text-slate-400 text-xs font-bold mt-3">Loading audit log...</Text>
          </View>
        ) : (
          <FlatList
            data={movements}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            onRefresh={refetch}
            refreshing={isRefetching}
            ListEmptyComponent={
              <View className="items-center justify-center p-8 bg-white rounded-2xl border border-slate-100 mt-4">
                <MaterialCommunityIcons name="history" size={40} color="#CBD5E1" />
                <Text className="text-slate-500 text-xs font-bold mt-2">No stock movements logged yet</Text>
                <Text className="text-slate-400 text-[10px] mt-1">Stock actions appear here</Text>
              </View>
            }
            renderItem={({ item }) => (
              <StockMovementItem movement={item} showProduct={true} />
            )}
          />
        )}
      </View>
    </View>
  );
}
