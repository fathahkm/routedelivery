import React from 'react';
import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StockMovement } from '../services/api/productApi';

interface StockMovementItemProps {
  movement: StockMovement;
  showProduct?: boolean;
}

export default function StockMovementItem({
  movement,
  showProduct = false,
}: StockMovementItemProps) {
  const {
    movementType,
    quantity,
    previousStock,
    newStock,
    referenceType,
    notes,
    createdBy,
    createdAt,
    product,
  } = movement;

  let iconName: keyof typeof MaterialCommunityIcons.glyphMap = 'swap-vertical';
  let colorClass = 'text-slate-600';
  let bgClass = 'bg-slate-50 border-slate-100';
  let textLabel = 'Adjustment';
  let prefix = '';

  const isIncrease = previousStock < newStock;

  switch (movementType) {
    case 'PURCHASE':
      iconName = 'package-down';
      colorClass = 'text-emerald-600';
      bgClass = 'bg-emerald-50 border-emerald-100';
      textLabel = 'Purchase Received';
      prefix = '+';
      break;
    case 'SALE':
      iconName = 'cart-outline';
      colorClass = 'text-blue-600';
      bgClass = 'bg-blue-50 border-blue-100';
      textLabel = 'Sale Billing';
      prefix = '-';
      break;
    case 'DAMAGE':
      iconName = 'alert-octagon-outline';
      colorClass = 'text-rose-600';
      bgClass = 'bg-rose-50 border-rose-100';
      textLabel = 'Damaged Stock';
      prefix = '-';
      break;
    case 'ADJUSTMENT':
      iconName = 'ballot-recount-outline';
      colorClass = isIncrease ? 'text-violet-600' : 'text-slate-600';
      bgClass = isIncrease ? 'bg-violet-50 border-violet-100' : 'bg-slate-100/70 border-slate-200/50';
      textLabel = 'Manual Adjust';
      prefix = isIncrease ? '+' : '-';
      break;
  }

  // Format Date beautifully
  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const productName = typeof product === 'object' && product ? product.name : '';
  const productSku = typeof product === 'object' && product ? product.sku : '';

  return (
    <View className="flex-row mb-4">
      {/* Timeline Graphic indicator */}
      <View className="items-center mr-3">
        <View className={`w-8 h-8 rounded-full border items-center justify-center ${bgClass}`}>
          <MaterialCommunityIcons name={iconName} size={16} className={colorClass} />
        </View>
        <View className="w-[1.5px] flex-grow bg-slate-100 mt-2" />
      </View>

      {/* Details Box */}
      <View className="flex-1 bg-white border border-slate-100 rounded-xl p-3">
        {/* Header Row */}
        <View className="flex-row justify-between items-start">
          <View className="flex-1 mr-2">
            <Text className="text-slate-800 text-xs font-bold leading-tight">
              {textLabel}
            </Text>
            {showProduct && productName ? (
              <Text className="text-slate-500 text-[10px] font-semibold mt-0.5">
                {productName} ({productSku})
              </Text>
            ) : null}
            {referenceType ? (
              <Text className="text-slate-400 text-[9px] font-medium uppercase mt-0.5">
                Ref: {referenceType}
              </Text>
            ) : null}
          </View>
          <View className="items-end">
            <Text className={`text-xs font-extrabold ${colorClass}`}>
              {prefix}
              {quantity}
            </Text>
            <Text className="text-slate-400 text-[8px] font-bold mt-0.5">
              Stock: {previousStock} → {newStock}
            </Text>
          </View>
        </View>

        {/* Notes / Reason */}
        {notes ? (
          <View className="bg-slate-50 rounded-lg p-2 mt-2 border border-slate-100/50">
            <Text className="text-slate-500 text-[9px] font-semibold italic leading-normal">
              "{notes}"
            </Text>
          </View>
        ) : null}

        {/* Footer Meta Row */}
        <View className="flex-row justify-between items-center mt-2.5 pt-2 border-t border-slate-50">
          {createdBy?.name ? (
            <View className="flex-row items-center">
              <MaterialCommunityIcons name="account-circle-outline" size={10} color="#94A3B8" />
              <Text className="text-slate-400 text-[8px] font-bold ml-1">
                {createdBy.name}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <Text className="text-slate-400 text-[8px] font-medium">
            {formattedDate}
          </Text>
        </View>
      </View>
    </View>
  );
}
