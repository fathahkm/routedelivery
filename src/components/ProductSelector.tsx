import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Text, TouchableOpacity, View } from 'react-native';
import { productApi, ProductSummary } from '../services/api/productApi';
import SearchBar from './SearchBar';
import StockBadge from './StockBadge';

interface ProductSelectorProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (product: ProductSummary) => void;
  title?: string;
  excludeProductIds?: string[];
}

export default function ProductSelector({
  visible,
  onClose,
  onSelect,
  title = 'Select Product SKU',
  excludeProductIds = [],
}: ProductSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch products from backend via TanStack Query
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products', searchQuery],
    queryFn: () => productApi.list({ search: searchQuery }),
    enabled: visible,
  });

  // Filter out excluded products
  const filteredProducts = products.filter(
    (p) => p.isActive && !excludeProductIds.includes(p.id)
  );

  const handleSelect = (product: ProductSummary) => {
    onSelect(product);
    onClose();
    setSearchQuery('');
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-end">
        <View className="bg-white rounded-t-[32px] h-[85%] px-4 pt-6 pb-6">
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-slate-100">
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="cube-outline" size={20} color="#F97316" className="mr-2" />
              <Text className="text-slate-800 text-base font-extrabold">{title}</Text>
            </View>
            <TouchableOpacity onPress={onClose} className="p-1 bg-slate-100 rounded-full">
              <MaterialCommunityIcons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by product name or SKU..."
            className="mb-3"
          />

          {/* Product List */}
          {isLoading ? (
            <View className="flex-1 justify-center items-center">
              <ActivityIndicator size="large" color="#F97316" />
              <Text className="text-slate-400 text-xs font-semibold mt-2">Loading catalog...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredProducts}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View className="items-center justify-center p-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 mt-4">
                  <MaterialCommunityIcons name="package-variant" size={40} color="#CBD5E1" />
                  <Text className="text-slate-500 text-xs font-bold mt-2">
                    No active product matching filters
                  </Text>
                </View>
              }
              renderItem={({ item }) => {
                const isLow = item.currentStock <= item.lowStockThreshold;

                return (
                  <TouchableOpacity
                    onPress={() => handleSelect(item)}
                    activeOpacity={0.7}
                    className="flex-row justify-between items-center p-3 border border-slate-100 rounded-xl mb-2.5 bg-slate-50/50 hover:bg-slate-50"
                  >
                    <View className="flex-1 mr-3">
                      <View className="flex-row items-center flex-wrap">
                        <Text className="text-slate-800 text-sm font-extrabold leading-tight mr-2">
                          {item.name}
                        </Text>
                      </View>
                      <Text className="text-slate-400 text-[9px] font-semibold mt-1">
                        SKU: {item.sku}
                      </Text>
                    </View>

                    <View className="items-end">
                      <Text className="text-slate-800 text-xs font-extrabold mb-1">
                        ₹{item.sellingPrice}
                      </Text>
                      <StockBadge stock={item.currentStock} minStock={item.lowStockThreshold} unit={item.unit} />
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}
