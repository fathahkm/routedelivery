import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Text, TouchableOpacity, View, ScrollView } from 'react-native';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import SearchBar from '../../components/SearchBar';
import StatusBadge from '../../components/StatusBadge';
import { billApi } from '../../services/api/billApi';
import { useDataStore } from '../../store/dataStore';

import EmptyState from '../../components/EmptyState';

const statusFilters = ['All', 'PAID', 'PARTIAL', 'DUE'] as const;

export default function BillHistoryScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<(typeof statusFilters)[number]>('All');
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  const { routes } = useDataStore();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['bills-history', status],
    queryFn: () => {
      // Map status badge text to backend paymentStatus filter
      let paymentStatusFilter: string | undefined;
      if (status === 'PAID') paymentStatusFilter = 'PAID';
      if (status === 'PARTIAL') paymentStatusFilter = 'PARTIAL';
      if (status === 'DUE') paymentStatusFilter = 'DUE';
      return billApi.list({ paymentStatus: paymentStatusFilter });
    },
  });

  const bills = data ?? [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bills.filter((bill) => {
      // 1. Filter by Route (if route is selected)
      const matchesRoute =
        selectedRouteId === null ||
        bill.customer?.route?.id === selectedRouteId ||
        (bill.customer as any).route_id === selectedRouteId;

      // 2. Filter by Search Query
      const matchesSearch =
        !q ||
        bill.billNumber.toLowerCase().includes(q) ||
        bill.customer?.name?.toLowerCase().includes(q) ||
        bill.customer?.phone?.includes(q);

      return matchesRoute && matchesSearch;
    });
  }, [query, bills, selectedRouteId]);

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Delivery Bills History"
        subtitle="Sales ledger and collection tracking"
        showBack={true}
        rightAction={
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/billing')}
            className="flex-row items-center bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="calculator-variant" size={15} color="#F97316" />
            <Text className="text-primary text-[10px] font-bold uppercase tracking-wider ml-1">
              New Invoice
            </Text>
          </TouchableOpacity>
        }
      />

      <View className="px-4 pt-4">
        {/* Search bar */}
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search by customer, invoice or phone..."
        />

        {/* Route Selector Horizontal Bar */}
        <View className="mt-3">
          <Text className="text-[10px] font-bold text-slate-400 mb-1.5 uppercase ml-1">Route Filter</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row py-0.5">
            <TouchableOpacity
              onPress={() => setSelectedRouteId(null)}
              className={`px-3 py-1 rounded-full mr-2 border ${!selectedRouteId ? 'bg-primary border-primary' : 'bg-white border-slate-200'}`}
            >
              <Text className={`text-[9px] font-bold uppercase ${!selectedRouteId ? 'text-white' : 'text-slate-500'}`}>
                All Routes
              </Text>
            </TouchableOpacity>
            {routes.map((route) => (
              <TouchableOpacity
                key={route.id}
                onPress={() => setSelectedRouteId(route.id)}
                className={`px-3 py-1 rounded-full mr-2 border ${selectedRouteId === route.id ? 'bg-primary border-primary' : 'bg-white border-slate-200'}`}
              >
                <Text className={`text-[9px] font-bold uppercase ${selectedRouteId === route.id ? 'text-white' : 'text-slate-500'}`}>
                  {route.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Status Badges Selector */}
        <View className="flex-row gap-2 mt-3 mb-1">
          {statusFilters.map((item) => (
            <TouchableOpacity
              key={item}
              onPress={() => setStatus(item)}
              className={`px-3 py-1.5 rounded-full border ${
                status === item
                  ? 'bg-slate-900 border-slate-900'
                  : 'bg-white border-slate-200'
              }`}
            >
              <Text
                className={`text-[9px] font-bold uppercase tracking-wider ${
                  status === item ? 'text-white' : 'text-slate-500'
                }`}
              >
                {item === 'All' ? 'All Payments' : item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View className="flex-1 px-4 pt-3">
        {isLoading ? (
          <LoadingSpinner message="Fetching invoices..." fullscreen={false} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            onRefresh={refetch}
            refreshing={isLoading}
            ListEmptyComponent={
              <EmptyState
                icon="receipt"
                title="No Delivery Bills Found"
                description="No billing histories exist for this filter setup. Start invoicing customers using the instant POS tab."
                actionTitle="New Invoice"
                onActionPress={() => router.push('/(tabs)/billing')}
              />
            }
            renderItem={({ item }) => {
              const dateStr = item.createdAt 
                ? new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
                : '';
              
              // Map payment status code back to human-readable strings for StatusBadge
              const displayStatus = item.paymentStatus === 'PAID' ? 'Paid' : item.paymentStatus === 'PARTIAL' ? 'Partially Paid' : 'Pending';

              return (
                <AppCard onPress={() => router.push(`/bills/${item.id}`)}>
                  <View className="flex-row justify-between items-start">
                    <View className="flex-1 mr-3">
                      <View className="flex-row items-center mb-1">
                        <Text className="text-slate-800 text-sm font-extrabold mr-2 leading-tight">
                          {item.customer?.name || 'Walk-in Store'}
                        </Text>
                        <StatusBadge status={displayStatus} />
                      </View>
                      <Text className="text-slate-400 text-[10px] font-bold mt-0.5">
                        Invoice: {item.billNumber}
                      </Text>
                      <View className="flex-row items-center mt-1">
                        <MaterialCommunityIcons name="clock-outline" size={11} color="#94A3B8" />
                        <Text className="text-slate-400 text-[9px] font-semibold ml-1">
                          {dateStr} • Route: {item.customer?.route?.name || 'General Route'}
                        </Text>
                      </View>
                    </View>
                    
                    <View className="items-end">
                      <Text className="text-slate-800 text-sm font-black">
                        ₹{item.totalAmount.toFixed(0)}
                      </Text>
                      {item.dueAmount > 0 && (
                        <Text className="text-rose-500 text-[9px] font-bold mt-0.5">
                          ₹{item.dueAmount.toFixed(0)} Due
                        </Text>
                      )}
                    </View>
                  </View>

                  <View className="flex-row justify-between mt-3 pt-3 border-t border-slate-100">
                    <Text className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                      Paid: ₹{item.paidAmount.toFixed(0)}
                    </Text>
                    <Text className="text-slate-500 text-[9px] font-bold uppercase tracking-wider">
                      Outstanding: ₹{item.dueAmount.toFixed(0)}
                    </Text>
                  </View>
                </AppCard>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}
