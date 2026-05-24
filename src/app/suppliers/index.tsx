import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Text, TouchableOpacity, View } from 'react-native';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import SearchBar from '../../components/SearchBar';
import { supplierApi } from '../../services/api/supplierApi';

export default function SuppliersScreen() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['suppliers'],
    queryFn: supplierApi.list,
  });

  const suppliers = data ?? [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((supplier) =>
      supplier.name.toLowerCase().includes(q) || supplier.phone.includes(q)
    );
  }, [query, suppliers]);

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Suppliers"
        subtitle="Vendor balances & history"
        showBack={true}
        onBackPress={() => router.replace('/(tabs)/more')}
        rightAction={
          <TouchableOpacity
            onPress={() => router.push('/suppliers/add')}
            className="flex-row items-center bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="plus" size={16} color="#F97316" />
            <Text className="text-primary text-[10px] font-bold uppercase tracking-wider ml-1">
              Add Supplier
            </Text>
          </TouchableOpacity>
        }
      />

      <View className="px-4 pt-4">
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search by supplier or phone"
        />
      </View>

      <View className="flex-1 px-4 pt-3">
        {isLoading ? (
          <LoadingSpinner message="Loading suppliers..." fullscreen={false} />
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View className="items-center justify-center p-8 bg-white rounded-2xl border border-slate-100 mt-4">
                <MaterialCommunityIcons name="account-supervisor-outline" size={36} color="#94A3B8" />
                <Text className="text-slate-500 text-xs font-bold mt-2">
                  No suppliers found
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <AppCard onPress={() => router.push(`/suppliers/${item.id}`)}>
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 mr-3">
                    <Text className="text-slate-800 text-sm font-extrabold">
                      {item.name}
                    </Text>
                    <View className="flex-row items-center mt-1">
                      <MaterialCommunityIcons name="phone-outline" size={12} color="#64748B" />
                      <Text className="text-slate-500 text-[10px] font-semibold ml-1">
                        {item.phone}
                      </Text>
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="text-slate-400 text-[9px] font-bold uppercase tracking-wider">
                      Pending
                    </Text>
                    <Text
                      className={`text-sm font-black mt-0.5 ${
                        item.totalPending > 0 ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    >
                      ₹{item.totalPending.toFixed(0)}
                    </Text>
                  </View>
                </View>

              </AppCard>
            )}
          />
        )}
      </View>
    </View>
  );
}
