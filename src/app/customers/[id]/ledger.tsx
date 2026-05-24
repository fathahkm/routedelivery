import React from 'react';
import { View, Text, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppHeader from '../../../components/AppHeader';
import LedgerItem from '../../../components/LedgerItem';
import { customerApi } from '../../../services/api/customerApi';

export default function CustomerLedgerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  // Fetch full ledger entries
  const {
    data: entries = [],
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['customer-ledger', id],
    queryFn: () => customerApi.getLedger(id!, 100),
    enabled: !!id,
  });

  // Fetch customer name for header subtitle
  const { data: details } = useQuery({
    queryKey: ['customer-details', id],
    queryFn: () => customerApi.getDetails(id!),
    enabled: !!id,
  });

  const customerName = details?.customer?.name || 'Ledger Account';

  if (isLoading) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#F97316" />
        <Text className="text-slate-500 text-xs font-semibold mt-2">Loading full ledger timeline...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Receivable Ledger"
        subtitle={customerName}
        showBack={true}
        onBackPress={() => router.back()}
      />

      <View className="flex-1 px-4 pt-3">
        {/* Ledger account summary header */}
        {details?.metrics && (
          <View className="bg-white border border-slate-100 rounded-3xl p-4.5 mb-5 flex-row justify-between items-center">
            <View>
              <Text className="text-slate-400 text-[8px] font-bold uppercase tracking-wider">
                RECEIVABLE RUNNING BALANCE
              </Text>
              <Text className="text-slate-800 text-xl font-extrabold mt-0.5">
                ₹{details.metrics.outstandingBalance.toLocaleString('en-IN')}
              </Text>
            </View>
            <View className="items-end bg-slate-50 border border-slate-100/50 px-3 py-1.5 rounded-xl">
              <Text className="text-slate-500 text-[9px] font-bold uppercase">
                Approved credit
              </Text>
              <Text className="text-slate-700 text-xs font-extrabold mt-0.5">
                ₹{details.metrics.creditLimit.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>
        )}

        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={['#F97316']} tintColor="#F97316" />}
          ListEmptyComponent={
            <View className="items-center justify-center p-8 bg-white border border-slate-100 rounded-3xl mt-4">
              <MaterialCommunityIcons name="swap-horizontal" size={36} color="#94A3B8" />
              <Text className="text-slate-700 text-sm font-bold mt-2">Ledger is empty</Text>
              <Text className="text-slate-400 text-xs text-center mt-1">
                No delivery invoices or cash payment collections have been recorded for this client.
              </Text>
            </View>
          }
          renderItem={({ item }) => <LedgerItem entry={item} />}
        />
      </View>
    </View>
  );
}
