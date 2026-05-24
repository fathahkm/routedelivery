import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import StockBadge from '../../components/StockBadge';
import StockMovementItem from '../../components/StockMovementItem';
import { productApi } from '../../services/api/productApi';

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'movements' | 'purchases' | 'sales'>('movements');

  // Fetch details using TanStack Query
  const { data: details, isLoading, refetch } = useQuery({
    queryKey: ['product-details', id],
    queryFn: () => productApi.getDetails(id!),
    enabled: !!id,
  });

  // Deactivate mutation
  const deactivateMutation = useMutation({
    mutationFn: () => productApi.deactivate(id!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-details', id] });
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      Alert.alert('Success', 'Product successfully deactivated.');
    },
    onError: (error: any) => {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to deactivate product.');
    },
  });

  if (isLoading || !details) {
    return (
      <View className="flex-1 bg-slate-50 justify-center items-center">
        <ActivityIndicator size="large" color="#F97316" />
        <Text className="text-slate-400 text-xs font-bold mt-3">Loading product details...</Text>
      </View>
    );
  }

  const { product, recentMovements = [], recentPurchases = [], recentSales = [] } = details;

  const handleOpenEdit = () => {
    router.push(`/products/${product.id}/edit`);
  };

  const handleDeactivate = () => {
    Alert.alert(
      'Deactivate SKU',
      'Are you sure you want to de-register and deactivate this SKU item?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Deactivate', style: 'destructive', onPress: () => deactivateMutation.mutate() },
      ]
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader
        title="Product Details"
        subtitle={product.name}
        showBack={true}
        rightAction={
          product.isActive ? (
            <TouchableOpacity
              onPress={handleDeactivate}
              className="p-2 bg-rose-50 border border-rose-100 rounded-xl"
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={16} color="#EF4444" />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        {/* Core Product Summary */}
        <AppCard className="mb-4 bg-white border border-slate-100/80">
          <View className="flex-row justify-between items-start">
            <View className="flex-1 mr-2">
              <View className="flex-row items-center flex-wrap mb-1">
                {!product.isActive && (
                  <View className="bg-rose-50 px-2 py-0.5 rounded border border-rose-100">
                    <Text className="text-rose-600 text-[9px] font-bold uppercase tracking-wider">
                      Deactivated
                    </Text>
                  </View>
                )}
              </View>
              <Text className="text-slate-800 text-lg font-extrabold leading-tight">
                {product.name}
              </Text>
              <Text className="text-slate-400 text-xs font-bold mt-1 uppercase tracking-wide">
                SKU: {product.sku}
              </Text>
            </View>
            <StockBadge stock={product.currentStock} minStock={product.lowStockThreshold} unit={product.unit} />
          </View>

          {/* Pricing Box */}
          <View className="flex-row border-t border-slate-100 mt-4 pt-4">
            <View className="w-[50%] border-r border-slate-100">
              <Text className="text-slate-400 text-[10px] font-extrabold uppercase tracking-wide">
                Selling Price (M.R.P)
              </Text>
              <Text className="text-slate-800 text-xl font-extrabold mt-1">
                ₹{product.sellingPrice.toLocaleString('en-IN')}
              </Text>
              <Text className="text-slate-400 text-[8px] font-bold mt-0.5">
                per {product.unit || 'Pcs'}
              </Text>
            </View>
            <View className="w-[50%] pl-4">
              <Text className="text-slate-400 text-[10px] font-extrabold uppercase tracking-wide">
                Purchase Price (Cost)
              </Text>
              <Text className="text-slate-500 text-lg font-bold mt-1.5">
                ₹{product.purchasePrice.toLocaleString('en-IN')}
              </Text>
              <Text className="text-slate-400 text-[8px] font-bold mt-0.5">
                Target Margin:{' '}
                {product.purchasePrice > 0
                  ? (((product.sellingPrice - product.purchasePrice) / product.sellingPrice) * 100).toFixed(0)
                  : '0'}
                %
              </Text>
            </View>
          </View>

          {/* Additional details */}
          <View className="border-t border-slate-150 mt-4 pt-3 flex-row justify-between items-center">
            <Text className="text-slate-400 text-[10px] font-bold uppercase">
              Low Stock Threshold Alert: {product.lowStockThreshold} {product.unit || 'Pcs'}
            </Text>
          </View>
        </AppCard>

        {/* Primary Action Buttons */}
        <View className="flex-row justify-between mb-5">
          <TouchableOpacity
            onPress={() => router.push(`/products/${product.id}/edit`)}
            className="w-[48%] flex-row items-center justify-center bg-white border border-slate-200 py-3.5 rounded-2xl"
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="pencil-outline" size={18} color="#475569" className="mr-2" />
            <Text className="text-slate-700 text-sm font-bold">Edit Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push(`/products/${product.id}/adjust`)}
            disabled={!product.isActive}
            className={`w-[48%] flex-row items-center justify-center py-3.5 rounded-2xl border ${
              product.isActive
                ? 'bg-orange-500 border-orange-600'
                : 'bg-slate-200 border-slate-300 opacity-60'
            }`}
            activeOpacity={0.7}
          >
            <MaterialCommunityIcons name="swap-vertical" size={18} color="#FFFFFF" className="mr-2" />
            <Text className="text-white text-sm font-bold">Adjust Stock</Text>
          </TouchableOpacity>
        </View>

        {/* Dynamic Activity Timelines */}
        <View className="bg-white border border-slate-100 rounded-2xl p-4 mb-10">
          {/* Tabs Selector */}
          <View className="flex-row justify-between border-b border-slate-100 pb-3 mb-4">
            <TouchableOpacity
              onPress={() => setActiveTab('movements')}
              className={`pb-1 px-1 border-b-2 ${
                activeTab === 'movements' ? 'border-orange-500' : 'border-transparent'
              }`}
            >
              <Text
                className={`text-xs font-extrabold uppercase ${
                  activeTab === 'movements' ? 'text-primary' : 'text-slate-400'
                }`}
              >
                Movements ({recentMovements.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('purchases')}
              className={`pb-1 px-1 border-b-2 ${
                activeTab === 'purchases' ? 'border-orange-500' : 'border-transparent'
              }`}
            >
              <Text
                className={`text-xs font-extrabold uppercase ${
                  activeTab === 'purchases' ? 'text-primary' : 'text-slate-400'
                }`}
              >
                Purchases ({recentPurchases.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('sales')}
              className={`pb-1 px-1 border-b-2 ${
                activeTab === 'sales' ? 'border-orange-500' : 'border-transparent'
              }`}
            >
              <Text
                className={`text-xs font-extrabold uppercase ${
                  activeTab === 'sales' ? 'text-primary' : 'text-slate-400'
                }`}
              >
                Sales ({recentSales.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* TAB 1: Stock movements */}
          {activeTab === 'movements' && (
            <View>
              {recentMovements.length === 0 ? (
                <View className="items-center py-6">
                  <MaterialCommunityIcons name="clock-outline" size={24} color="#CBD5E1" />
                  <Text className="text-slate-400 text-[10px] font-bold mt-1.5">No recent stock movements</Text>
                </View>
              ) : (
                recentMovements.map((movement) => (
                  <StockMovementItem key={movement.id} movement={movement} />
                ))
              )}
            </View>
          )}

          {/* TAB 2: Recent Purchases */}
          {activeTab === 'purchases' && (
            <View>
              {recentPurchases.length === 0 ? (
                <View className="items-center py-6">
                  <MaterialCommunityIcons name="package-down" size={24} color="#CBD5E1" />
                  <Text className="text-slate-400 text-[10px] font-bold mt-1.5">No recent supplier purchases</Text>
                </View>
              ) : (
                recentPurchases.map((purchase) => (
                  <View key={purchase.id} className="py-2.5 border-b border-slate-50">
                    <View className="flex-row justify-between items-start">
                      <View className="flex-1 mr-2">
                        <Text className="text-slate-800 text-xs font-bold">{purchase.supplier?.name}</Text>
                        <Text className="text-slate-400 text-[8px] font-bold uppercase mt-0.5">
                          {new Date(purchase.createdAt).toLocaleDateString('en-IN')}
                        </Text>
                        <Text className="text-slate-500 text-[10px] font-semibold mt-1">
                          Qty: {purchase.quantity} x ₹{purchase.purchasePrice.toFixed(0)} = ₹
                          {purchase.subtotal.toFixed(0)}
                        </Text>
                      </View>
                      <Text className="text-slate-800 text-xs font-extrabold">₹{purchase.subtotal.toFixed(0)}</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {/* TAB 3: Recent Sales (bills) */}
          {activeTab === 'sales' && (
            <View>
              {recentSales.length === 0 ? (
                <View className="items-center py-6">
                  <MaterialCommunityIcons name="cart-outline" size={24} color="#CBD5E1" />
                  <Text className="text-slate-400 text-[10px] font-bold mt-1.5">No recent sales invoices</Text>
                </View>
              ) : (
                recentSales.map((sale) => (
                  <View key={sale.id} className="flex-row justify-between items-center py-2.5 border-b border-slate-50">
                    <View className="flex-1 mr-2">
                      <Text className="text-slate-800 text-xs font-bold">{sale.customer?.name}</Text>
                      <Text className="text-slate-400 text-[8px] font-bold uppercase mt-0.5">
                        {new Date(sale.createdAt).toLocaleDateString('en-IN')}
                      </Text>
                    </View>
                    <Text className="text-slate-800 text-xs font-extrabold">₹{sale.totalAmount}</Text>
                  </View>
                ))
              )}
            </View>
          )}
        </View>
      </ScrollView>

    </View>
  );
}
