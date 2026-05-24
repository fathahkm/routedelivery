import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import AmountRow from '../../components/AmountRow';
import AppCard from '../../components/AppCard';
import AppHeader from '../../components/AppHeader';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { purchaseApi } from '../../services/api/purchaseApi';

export default function PurchaseDetailsScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const purchaseId = params.id;

  const { data, isLoading } = useQuery({
    queryKey: ['purchase-details', purchaseId],
    queryFn: () => purchaseApi.details(purchaseId),
    enabled: !!purchaseId,
  });

  if (isLoading || !data) {
    return (
      <View className="flex-1 bg-slate-50">
        <AppHeader title="Purchase" subtitle="Loading details" showBack={true} />
        <LoadingSpinner message="Loading purchase..." />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <AppHeader title="Purchase Details" subtitle="Invoice and items" showBack={true} />

      <ScrollView className="flex-1 px-4 pt-4" showsVerticalScrollIndicator={false}>
        <AppCard>
          <Text className="text-slate-800 text-sm font-extrabold">
            {data.supplier.name}
          </Text>
          <Text className="text-slate-400 text-[10px] font-semibold mt-1">
            {data.invoiceNumber ? `Invoice ${data.invoiceNumber}` : 'Purchase'}
          </Text>
          <Text className="text-slate-400 text-[10px] font-semibold mt-1">
            {data.createdAt ? new Date(data.createdAt).toLocaleDateString() : ''}
          </Text>
          <View className="mt-3">
            <StatusBadge status={data.paymentStatus} />
          </View>
        </AppCard>

        <AppCard>
          <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            Items
          </Text>
          {data.items.map((item) => (
            <View key={item.product.id} className="border border-slate-100 rounded-xl p-3 mb-2">
              <Text className="text-slate-800 text-xs font-bold">{item.product.name}</Text>
              <Text className="text-slate-400 text-[10px] font-semibold mt-1">
                {item.product.sku}
              </Text>
              <View className="flex-row justify-between mt-2">
                <Text className="text-slate-500 text-[10px] font-semibold">
                  Qty: {item.quantity}
                </Text>
                <Text className="text-slate-500 text-[10px] font-semibold">
                  Price: ₹{item.purchasePrice.toFixed(0)}
                </Text>
              </View>
              <Text className="text-slate-600 text-[10px] font-semibold mt-1">
                Subtotal: ₹{item.subtotal.toFixed(0)}
              </Text>
            </View>
          ))}
        </AppCard>

        <AppCard>
          <Text className="text-slate-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            Totals
          </Text>
          <AmountRow label="Total" value={`₹${data.totalAmount.toFixed(0)}`} emphasize />
          <AmountRow label="Paid" value={`₹${data.paidAmount.toFixed(0)}`} />
          <AmountRow label="Due" value={`₹${data.dueAmount.toFixed(0)}`} />
        </AppCard>
        <View className="h-10" />
      </ScrollView>
    </View>
  );
}
