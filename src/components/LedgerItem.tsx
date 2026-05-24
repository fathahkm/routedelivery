import React from 'react';
import { View, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { CustomerLedgerEntry } from '../services/api/customerApi';

interface LedgerItemProps {
  entry: CustomerLedgerEntry;
}

export default function LedgerItem({ entry }: LedgerItemProps) {
  const { transactionType, referenceType, debit, credit, balance, notes, createdAt } = entry;

  const isBill = transactionType === 'BILL';

  // Format date
  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  let iconName: keyof typeof MaterialCommunityIcons.glyphMap = 'receipt';
  let colorClass = 'text-rose-600';
  let bgClass = 'bg-rose-50 border-rose-100';
  let label = 'Delivery Invoice';

  if (!isBill) {
    iconName = 'cash-check';
    colorClass = 'text-emerald-600';
    bgClass = 'bg-emerald-50 border-emerald-100';
    label = 'Payment Collected';
  }

  return (
    <View className="flex-row mb-3.5">
      {/* Visual Timeline Bullet */}
      <View className="items-center mr-3">
        <View className={`w-8 h-8 rounded-full border items-center justify-center ${bgClass}`}>
          <MaterialCommunityIcons name={iconName} size={15} className={colorClass} />
        </View>
        <View className="w-[1.5px] flex-grow bg-slate-100 mt-1.5" />
      </View>

      {/* Transaction Entry Info */}
      <View className="flex-1 bg-white border border-slate-100 rounded-xl p-3">
        <View className="flex-row justify-between items-start">
          <View className="flex-1 mr-2">
            <Text className="text-slate-800 text-xs font-bold leading-tight">
              {label}
            </Text>
            <Text className="text-slate-400 text-[9px] font-medium uppercase mt-0.5">
              Ref: {referenceType}
            </Text>
          </View>
          <View className="items-end">
            {isBill ? (
              <Text className="text-xs font-extrabold text-rose-600">
                +₹{debit.toLocaleString('en-IN')}
              </Text>
            ) : (
              <Text className="text-xs font-extrabold text-emerald-600">
                -₹{credit.toLocaleString('en-IN')}
              </Text>
            )}
            <Text className="text-slate-500 text-[9px] font-bold mt-0.5">
              Balance: ₹{balance.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Notes/Comments */}
        {notes ? (
          <View className="bg-slate-50 rounded-lg p-2 mt-2 border border-slate-100/50">
            <Text className="text-slate-500 text-[9px] font-semibold italic">
              "{notes}"
            </Text>
          </View>
        ) : null}

        {/* Footer date */}
        <View className="flex-row justify-between items-center mt-2 pt-2 border-t border-slate-50">
          <View />
          <Text className="text-slate-400 text-[8px] font-medium">
            {formattedDate}
          </Text>
        </View>
      </View>
    </View>
  );
}
