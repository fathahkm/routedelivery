import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import SearchBar from '../../components/SearchBar';
import StatusBadge from '../../components/StatusBadge';
import { purchaseApi } from '../../services/api/purchaseApi';

import EmptyState from '../../components/EmptyState';

const statusFilters = ['All', 'PAID', 'PARTIAL', 'DUE'] as const;

export default function PurchasesScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<(typeof statusFilters)[number]>('All');

  const { data, isLoading } = useQuery({
    queryKey: ['purchases', status],
    queryFn: () => purchaseApi.list(status === 'All' ? undefined : { status }),
  });

  const purchases = data ?? [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return purchases;
    return purchases.filter((purchase) => {
      const supplierName = purchase.supplier?.name?.toLowerCase() ?? '';
      const invoice = purchase.invoiceNumber?.toLowerCase() ?? '';
      return supplierName.includes(q) || invoice.includes(q);
    });
  }, [query, purchases]);

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Purchases"
        subtitle="Stock intake & payment status"
        showBack={true}
        rightAction={
          <TouchableOpacity
            onPress={() => router.push('/purchases/create')}
            className="flex-row items-center bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="plus" size={16} color="#F97316" />
            <Text className="text-primary text-[10px] font-bold uppercase tracking-wider ml-1">
              New Purchase
            </Text>
          </TouchableOpacity>
        }
      />

      <View className="px-4 pt-4">
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search by supplier or invoice"
        />
        <View className="flex-row gap-2 mt-3">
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
                className={`text-[10px] font-bold uppercase tracking-wider ${
                  status === item ? 'text-white' : 'text-slate-500'
                }`}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View className="flex-1 px-4 pt-3">
        {isLoading ? (
          <LoadingSpinner message="Loading purchases..." fullscreen={false} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <EmptyState
                icon="truck-delivery-outline"
                title="No Purchases Found"
                description="No procurement orders have been registered yet. Track inventory intake from suppliers by logging a purchase."
                actionTitle="New Purchase Log"
                onActionPress={() => router.push('/purchases/create')}
              />
            }
            renderItem={({ item }) => (
              <AppCard onPress={() => router.push(`/purchases/${item.id}`)}>
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 mr-3">
                    <Text className="text-slate-800 text-sm font-extrabold">
                      {item.supplier?.name ?? 'Supplier'}
                    </Text>
                    <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                      {item.invoiceNumber ? `Invoice ${item.invoiceNumber}` : 'Purchase'}
                    </Text>
                    <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                      {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''}
                    </Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-slate-800 text-sm font-black">
                      ₹{item.totalAmount.toFixed(0)}
                    </Text>
                    <StatusBadge status={item.paymentStatus} />
                  </View>
                </View>

                <View className="flex-row justify-between mt-3 pt-3 border-t border-slate-100">
                  <Text className="text-slate-500 text-[10px] font-semibold">
                    Paid: ₹{item.paidAmount.toFixed(0)}
                  </Text>
                  <Text className="text-slate-500 text-[10px] font-semibold">
                    Due: ₹{item.dueAmount.toFixed(0)}
                  </Text>
                </View>
              </AppCard>
            )}
          />
        )}
      </View>
    </View>
  );
}
