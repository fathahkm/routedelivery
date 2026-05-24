import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native';
import AppHeader from '../../components/AppHeader';
import FloatingActionButton from '../../components/FloatingActionButton';
import InventoryCard from '../../components/InventoryCard';
import SearchBar from '../../components/SearchBar';
import { productApi } from '../../services/api/productApi';

import EmptyState from '../../components/EmptyState';

export default function ProductsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch product list using TanStack Query
  const { data: products = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['products', searchQuery],
    queryFn: () => productApi.list({ search: searchQuery }),
  });

  const handleCardPress = (id: string) => {
    router.push(`/products/${id}`);
  };

  const handleAdjustPress = (id: string) => {
    router.push(`/products/${id}/adjust`);
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Inventory Catalog"
        subtitle="Stock Levels & SKU Pricing"
        rightAction={
          <TouchableOpacity
            onPress={() => router.push('/products/movements')}
            className="flex-row items-center bg-orange-50 border border-orange-100 px-3 py-1.5 rounded-lg"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="history" size={16} color="#F97316" className="mr-1" />
            <Text className="text-primary text-[10px] font-bold uppercase tracking-wider">History</Text>
          </TouchableOpacity>
        }
      />

      <View className="flex-1 p-4 pb-0">
        {/* Search Input */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search products by name or SKU..."
          className="mb-3"
        />

        {/* Products List */}
        {isLoading && !isRefetching ? (
          <View className="flex-1 justify-center items-center">
            <ActivityIndicator size="large" color="#F97316" />
            <Text className="text-slate-400 text-xs font-bold mt-3">Loading catalog...</Text>
          </View>
        ) : (
          <FlatList
            data={products}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            onRefresh={refetch}
            refreshing={isRefetching}
            ListFooterComponent={<View className="h-20" />}
            ListEmptyComponent={
              <EmptyState
                icon="package-variant"
                title="No Products Found"
                description="No matching items are available in inventory. Swipe down to refresh or register a new SKU."
                actionTitle="Register New SKU"
                onActionPress={() => router.push('/products/add')}
              />
            }
            renderItem={({ item }) => (
              <InventoryCard
                product={item}
                onPress={() => handleCardPress(item.id)}
                onAdjustPress={() => handleAdjustPress(item.id)}
              />
            )}
          />
        )}
      </View>

      {/* FAB to Add SKU Screen */}
      <FloatingActionButton
        icon="package-variant-plus"
        onPress={() => router.push('/products/add')}
      />
    </View>
  );
}
