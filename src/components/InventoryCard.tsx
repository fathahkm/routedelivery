import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { ProductSummary } from '../services/api/productApi';
import AppCard from './AppCard';
import LowStockIndicator from './LowStockIndicator';
import StockBadge from './StockBadge';

interface InventoryCardProps {
  product: ProductSummary;
  onPress?: () => void;
  onAdjustPress?: () => void;
}

export default function InventoryCard({
  product,
  onPress,
  onAdjustPress,
}: InventoryCardProps) {
  const { name, sku, unit = 'Pcs', sellingPrice, purchasePrice, currentStock, lowStockThreshold, isActive } = product;

  return (
    <AppCard className="mb-3.5 py-4 border border-slate-100/80 bg-white">
      <TouchableOpacity onPress={onPress} activeOpacity={0.7} className="flex-1">
        {/* Status */}
        <View className="flex-row justify-between items-center mb-1">
          <View className="flex-row items-center">
            {!isActive && (
              <View className="bg-rose-50 px-2 py-0.5 rounded ml-2 border border-rose-100">
                <Text className="text-rose-600 text-[9px] font-bold uppercase tracking-wider">
                  Deactivated
                </Text>
              </View>
            )}
          </View>
          <StockBadge stock={currentStock} minStock={lowStockThreshold} unit={unit} />
        </View>

        {/* Product Name */}
        <Text className={`text-slate-800 text-base font-extrabold leading-tight mt-1 ${!isActive ? 'opacity-50' : ''}`}>
          {name}
        </Text>

        {/* SKU */}
        <Text className="text-slate-400 text-[10px] font-bold mt-0.5 uppercase tracking-wide">
          SKU: {sku}
        </Text>

        {/* Prices and Info Row */}
        <View className="flex-row justify-between items-center mt-3 pt-3 border-t border-slate-50">
          <View className="flex-row items-center">
            <View className="mr-4">
              <Text className="text-slate-400 text-[9px] font-extrabold uppercase tracking-wide">
                Selling Price
              </Text>
              <Text className="text-slate-800 text-sm font-extrabold mt-0.5">
                ₹{sellingPrice.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
              </Text>
            </View>
            <View>
              <Text className="text-slate-400 text-[9px] font-extrabold uppercase tracking-wide">
                Purchase Price
              </Text>
              <Text className="text-slate-500 text-xs font-semibold mt-0.5">
                ₹{purchasePrice.toLocaleString('en-IN', { minimumFractionDigits: 0 })}
              </Text>
            </View>
          </View>

          {/* Quick stock adjustment icon */}
          {isActive && onAdjustPress && (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                onAdjustPress();
              }}
              className="bg-orange-50 hover:bg-orange-100 border border-orange-100 p-2 rounded-xl"
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="swap-vertical" size={16} color="#F97316" />
            </TouchableOpacity>
          )}
        </View>

        {/* Low Stock Inline Alert */}
        {isActive && <LowStockIndicator stock={currentStock} threshold={lowStockThreshold} />}
      </TouchableOpacity>
    </AppCard>
  );
}
